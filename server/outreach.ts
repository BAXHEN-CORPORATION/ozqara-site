import { createCipheriv, createDecipheriv, randomBytes, randomInt } from 'node:crypto';
import {
  outreachInputSchema,
  eligibleVariants,
  renderOutreach,
  variants,
  type OutreachMessage,
  type OutreachMetric,
  type VariantId,
} from '../src/domain/outreach';
import type { Locale } from '../src/domain/model';
import { hash, now, token, type Store } from './store';

export class OutreachStore {
  constructor(private store: Store) {
    store.db.exec(`CREATE TABLE IF NOT EXISTS outreach_messages (
      id TEXT PRIMARY KEY, case_id TEXT UNIQUE NOT NULL REFERENCES cases(id),
      variant TEXT NOT NULL, locale TEXT NOT NULL, instagram TEXT NOT NULL, body TEXT NOT NULL,
      token_hash TEXT UNIQUE NOT NULL, secret TEXT NOT NULL, invitation_hash TEXT NOT NULL,
      created_at TEXT NOT NULL, sent_at TEXT, clicked_at TEXT, progressed_at TEXT);
      CREATE INDEX IF NOT EXISTS outreach_variant ON outreach_messages(variant,locale);`);
  }
  private seal(raw: string) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.store.batchKey(), iv);
    const body = Buffer.concat([cipher.update(raw, 'utf8'), cipher.final()]);
    return [iv, cipher.getAuthTag(), body].map((part) => part.toString('base64url')).join('.');
  }
  private unseal(secret: string) {
    const [iv, tag, body] = secret.split('.').map((part) => Buffer.from(part, 'base64url'));
    const cipher = createDecipheriv('aes-256-gcm', this.store.batchKey(), iv!);
    cipher.setAuthTag(tag!);
    return Buffer.concat([cipher.update(body!), cipher.final()]).toString('utf8');
  }
  resolve(raw: string): string | null {
    const row = this.store.db
      .prepare('SELECT case_id,invitation_hash FROM outreach_messages WHERE token_hash=?')
      .get(hash(raw));
    if (!row) return null;
    const item = this.store.get(String(row.case_id));
    return item.tokenHash === row.invitation_hash ? item.id : null;
  }
  get(caseId: string, base: string): OutreachMessage | null {
    const item = this.store.get(caseId);
    const row = this.store.db
      .prepare('SELECT * FROM outreach_messages WHERE case_id=?')
      .get(caseId);
    if (!row) return null;
    const inviteUrl = `${base}/convite/?c=${this.unseal(String(row.secret))}`;
    return {
      id: String(row.id),
      caseId,
      variant: row.variant as VariantId,
      locale: row.locale as Locale,
      instagram: JSON.parse(String(row.instagram)),
      body: String(row.body),
      inviteUrl,
      previewUrl: `${inviteUrl}&preview=1`,
      message: `${row.body}\n${inviteUrl}`,
      active: row.invitation_hash === item.tokenHash,
      createdAt: String(row.created_at),
      sentAt: row.sent_at ? String(row.sent_at) : null,
      clickedAt: row.clicked_at ? String(row.clicked_at) : null,
      progressedAt: row.progressed_at ? String(row.progressed_at) : null,
    };
  }
  prepare(caseId: string, input: unknown, base: string, existingToken?: string): OutreachMessage {
    const data = outreachInputSchema.parse(input);
    const item = this.store.get(caseId);
    const previous = this.store.db
      .prepare('SELECT sent_at,secret,invitation_hash FROM outreach_messages WHERE case_id=?')
      .get(caseId);
    if (previous?.sent_at)
      throw new Error(
        'Esta mensagem já foi enviada. A variação e o texto foram preservados para medir seus resultados.'
      );
    const eligible = eligibleVariants(data.instagram).filter(
      (entry) => data.variant !== 'auto' || !entry.manualOnly
    );
    if (data.variant !== 'auto' && !eligible.some((variant) => variant.id === data.variant))
      throw new Error(
        'Faltam informações do Instagram para esta variação. Preencha os campos indicados ou escolha outra.'
      );
    const counts = new Map(
      this.store.db
        .prepare(
          'SELECT variant,COUNT(*) AS n FROM outreach_messages WHERE locale=? AND case_id<>? GROUP BY variant'
        )
        .all(item.locale, caseId)
        .map((row) => [String(row.variant), Number(row.n)])
    );
    const minimum = Math.min(...eligible.map((variant) => counts.get(variant.id) ?? 0));
    const candidates = eligible.filter((variant) => (counts.get(variant.id) ?? 0) === minimum);
    const variant =
      data.variant === 'auto' ? candidates[randomInt(candidates.length)]!.id : data.variant;
    if (existingToken && hash(existingToken) !== item.tokenHash)
      throw new Error('O link informado não é o convite atual desta pessoa.');
    const raw =
      existingToken ??
      (previous?.invitation_hash === item.tokenHash
        ? this.unseal(String(previous.secret))
        : token());
    const secret = this.seal(raw);
    this.store.db
      .prepare(
        `INSERT INTO outreach_messages(id,case_id,variant,locale,instagram,body,token_hash,secret,invitation_hash,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(case_id) DO UPDATE SET
      id=excluded.id,variant=excluded.variant,locale=excluded.locale,instagram=excluded.instagram,
      body=excluded.body,token_hash=excluded.token_hash,secret=excluded.secret,invitation_hash=excluded.invitation_hash,
      created_at=excluded.created_at,clicked_at=NULL,progressed_at=NULL`
      )
      .run(
        token(),
        caseId,
        variant,
        item.locale,
        JSON.stringify(data.instagram),
        renderOutreach(item.name, item.locale, variant, data.instagram),
        hash(raw),
        secret,
        item.tokenHash,
        now()
      );
    this.store.event(caseId, 'operator', 'outreach-prepared', {
      variant,
      sourceUrl: data.instagram.sourceUrl,
    });
    return this.get(caseId, base)!;
  }
  markSent(caseId: string, messageId: string, base: string) {
    const current = this.get(caseId, base);
    if (!current || current.id !== messageId || !current.active)
      throw new Error('A mensagem foi substituída. Atualize antes de confirmar o envio.');
    const result = this.store.db
      .prepare('UPDATE outreach_messages SET sent_at=? WHERE case_id=? AND sent_at IS NULL')
      .run(now(), caseId);
    if (result.changes)
      this.store.event(caseId, 'operator', 'outreach-sent', { variant: current.variant });
    return this.get(caseId, base)!;
  }
  visit(raw: string) {
    if (!this.resolve(raw)) return;
    this.store.db
      .prepare('UPDATE outreach_messages SET clicked_at=COALESCE(clicked_at,?) WHERE token_hash=?')
      .run(now(), hash(raw));
  }
  progress(raw: string) {
    if (!this.resolve(raw)) return;
    this.store.db
      .prepare(
        'UPDATE outreach_messages SET clicked_at=COALESCE(clicked_at,?),progressed_at=COALESCE(progressed_at,?) WHERE token_hash=?'
      )
      .run(now(), now(), hash(raw));
  }
  metrics(locale?: Locale): OutreachMetric[] {
    const rows = this.store.db
      .prepare(
        `SELECT m.*,c.data FROM outreach_messages m JOIN cases c ON c.id=m.case_id ${locale ? 'WHERE m.locale=?' : ''}`
      )
      .all(...(locale ? [locale] : []));
    return variants.map(({ id, name }) => {
      const prepared = rows.filter((row) => row.variant === id);
      const sent = prepared.filter((row) => row.sent_at);
      const clicked = sent.filter((row) => row.clicked_at).length;
      return {
        variant: id,
        name,
        prepared: prepared.length,
        sent: sent.length,
        clicked,
        progressed: sent.filter((row) => row.progressed_at).length,
        accepted: sent.filter((row) => JSON.parse(String(row.data)).acceptedAmount !== null).length,
        paid: sent.filter((row) => JSON.parse(String(row.data)).paidAt).length,
        ctr: sent.length ? clicked / sent.length : null,
      };
    });
  }
}
