import { DatabaseSync } from 'node:sqlite';
import { randomBytes, createHash, createCipheriv, createDecipheriv } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { OutreachStore } from './outreach';
import {
  type Participation,
  type PublicArticle,
  type InvitationView,
  currentAmount,
  createSchema,
  locales,
  type Locale,
  publicationBlockers,
  textSchema,
  participantProfileSchema,
} from '../src/domain/model';
import {
  batchSchema,
  duplicateNames,
  type BatchSummary,
  type BatchResult,
} from '../src/domain/batch';

export const hash = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
export const token = () => randomBytes(24).toString('base64url');
export const now = () => new Date().toISOString();
const identifier = /^[a-zA-Z0-9_-]{10,80}$/;
export class Store {
  readonly db: DatabaseSync;
  readonly outreach: OutreachStore;
  constructor(readonly root: string) {
    mkdirSync(root, { recursive: true });
    this.db = new DatabaseSync(path.join(root, 'site.sqlite'));
    this.db.exec(`PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;
      CREATE TABLE IF NOT EXISTS cases(id TEXT PRIMARY KEY, token_hash TEXT UNIQUE NOT NULL, data TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY, case_id TEXT NOT NULL, actor TEXT NOT NULL, kind TEXT NOT NULL, at TEXT NOT NULL, detail TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS batches(id TEXT PRIMARY KEY, request_key TEXT UNIQUE NOT NULL, input_hash TEXT NOT NULL, created_at TEXT NOT NULL, count INTEGER NOT NULL, result TEXT NOT NULL);`);
    this.outreach = new OutreachStore(this);
  }
  settings(): { demo: boolean } {
    const row = this.db.prepare('SELECT value FROM settings WHERE key=?').get('mode');
    return { demo: row?.value !== 'live' };
  }
  list(): Participation[] {
    return this.db
      .prepare('SELECT data FROM cases ORDER BY rowid DESC')
      .all()
      .map((row) => JSON.parse(String(row.data)) as Participation);
  }
  get(id: string): Participation {
    if (!identifier.test(id)) throw new Error('Participação inválida.');
    const row = this.db.prepare('SELECT data FROM cases WHERE id=?').get(id);
    if (!row) throw new Error('Participação não encontrada.');
    return JSON.parse(String(row.data)) as Participation;
  }
  fromToken(raw: string): Participation {
    if (!identifier.test(raw)) throw new Error('Convite não encontrado.');
    const row = this.db.prepare('SELECT data FROM cases WHERE token_hash=?').get(hash(raw));
    if (!row) {
      const id = this.outreach.resolve(raw);
      if (id) return this.get(id);
      throw new Error('Convite não encontrado.');
    }
    return JSON.parse(String(row.data)) as Participation;
  }
  fromPublic(id: string): Participation {
    const item = this.list().find((row) => row.publicId === id);
    if (!item) throw new Error('Matéria não encontrada.');
    return item;
  }
  fromReview(raw: string): Participation {
    if (!identifier.test(raw)) throw new Error('Revisão não encontrada.');
    const item = this.list().find((row) => row.reviewHash === hash(raw));
    if (!item) throw new Error('Revisão não encontrada ou substituída.');
    return item;
  }
  create(input: unknown): { item: Participation; inviteToken: string } {
    const data = createSchema.parse(input);
    if (data.outreach) this.batchKey();
    const inviteToken = token();
    const at = now();
    const item: Participation = {
      ...data,
      phone: data.phone ?? '',
      id: token(),
      tokenHash: hash(inviteToken),
      state: 'sealed',
      offerIndex: 0,
      acceptedAmount: null,
      revision: 1,
      coverInterest: false,
      paidAt: null,
      paymentReference: null,
      publicId: null,
      telegramUrl: null,
      vilaCaseId: null,
      received: false,
      receiptHash: null,
      publicNameAllowed: false,
      profileAllowed: false,
      contactAllowed: false,
      contact: '',
      area: '',
      subjects: [],
      profileCollectedAt: null,
      source: null,
      approval: null,
      reviewHash: null,
      photo: null,
      translations: {},
      publishedAt: null,
      archiveAt: null,
      closedAt: null,
      closeMode: null,
      createdAt: at,
      updatedAt: at,
    };
    this.db
      .prepare('INSERT INTO cases VALUES (?,?,?)')
      .run(item.id, item.tokenHash, JSON.stringify(item));
    this.event(item.id, 'operator', 'invitation-created', { locale: item.locale });
    if (data.outreach) this.outreach.prepare(item.id, data.outreach, '');
    return { item, inviteToken };
  }
  batchKey(): Buffer {
    const filename = path.join(this.root, 'batch-key.bin');
    if (!existsSync(filename)) {
      if (
        this.db.prepare('SELECT id FROM batches LIMIT 1').get() ||
        this.db.prepare('SELECT id FROM outreach_messages LIMIT 1').get()
      )
        throw new Error('Chave dos lotes ausente. Restaure batch-key.bin da cópia privada.');
      writeFileSync(filename, randomBytes(32), { flag: 'wx', mode: 0o600 });
    }
    const key = readFileSync(filename);
    if (key.length !== 32) throw new Error('Chave dos lotes inválida. Restaure a cópia privada.');
    return key;
  }
  batches(): BatchSummary[] {
    return this.db
      .prepare('SELECT id,created_at,count FROM batches ORDER BY rowid DESC')
      .all()
      .map((row) => ({
        id: String(row.id),
        createdAt: String(row.created_at),
        count: Number(row.count),
      }));
  }
  batch(id: string, base: string): BatchResult {
    if (!identifier.test(id)) throw new Error('Lote inválido.');
    const row = this.db.prepare('SELECT * FROM batches WHERE id=?').get(id);
    if (!row) throw new Error('Lote não encontrado.');
    const [iv, tag, body] = String(row.result)
      .split('.')
      .map((part) => Buffer.from(part, 'base64url'));
    const decipher = createDecipheriv('aes-256-gcm', this.batchKey(), iv!);
    decipher.setAuthTag(tag!);
    const entries = JSON.parse(
      Buffer.concat([decipher.update(body!), decipher.final()]).toString('utf8')
    ) as { id: string; inviteToken: string }[];
    return {
      id,
      createdAt: String(row.created_at),
      count: Number(row.count),
      rows: entries.map((entry) => {
        const item = this.get(entry.id);
        return {
          id: item.id,
          name: item.name,
          phone: item.phone ?? '',
          locale: item.locale,
          inviteUrl: `${base}/convite/?c=${entry.inviteToken}`,
          active: item.tokenHash === hash(entry.inviteToken),
          outreach: this.outreach.get(item.id, base) ?? undefined,
        };
      }),
    };
  }
  createBatch(input: unknown, base: string): BatchResult {
    const data = batchSchema.parse(input);
    if (!data.allowDuplicates && duplicateNames(data.rows).length)
      throw new Error('Há nomes repetidos. Confira a lista ou autorize pessoas com o mesmo nome.');
    const inputHash = hash(JSON.stringify(data));
    const key = this.batchKey();
    this.db.exec('BEGIN IMMEDIATE');
    let id: string;
    try {
      const prior = this.db
        .prepare('SELECT id,input_hash FROM batches WHERE request_key=?')
        .get(data.requestKey);
      if (prior) {
        if (prior.input_hash !== inputHash)
          throw new Error(
            'Este pedido já foi usado com outra lista. Atualize a prévia para gerar um novo lote.'
          );
        id = String(prior.id);
      } else {
        id = token();
        const entries = data.rows.map((row) => {
          const created = this.create(row);
          this.event(created.item.id, 'operator', 'batch-invitation-created', { batchId: id });
          return { id: created.item.id, inviteToken: created.inviteToken };
        });
        const iv = randomBytes(12),
          cipher = createCipheriv('aes-256-gcm', key, iv);
        const body = Buffer.concat([
          cipher.update(JSON.stringify(entries), 'utf8'),
          cipher.final(),
        ]);
        const encrypted = [iv, cipher.getAuthTag(), body]
          .map((part) => part.toString('base64url'))
          .join('.');
        this.db
          .prepare('INSERT INTO batches VALUES (?,?,?,?,?,?)')
          .run(id, data.requestKey, inputHash, now(), entries.length, encrypted);
      }
      this.db.exec('COMMIT');
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
    return this.batch(id, base);
  }
  receiveProfile(
    id: string,
    answers: Record<string, unknown>,
    receipt: { sha256: string; exportId: string }
  ): Participation {
    const field = (name: string) => (answers[name] as { text?: unknown } | undefined)?.text;
    const current = this.get(id);
    const parsed = participantProfileSchema.safeParse({
      area: field('area'),
      topics: field('topics'),
    });
    if (!parsed.success && current.profileCollectedAt !== undefined)
      throw new Error(
        'A coleta deve incluir área de atuação e assuntos respondidos pelo participante.'
      );
    return this.mutate(id, 'operator', 'vila-received', (row) => {
      if (row.closedAt) throw new Error('Participação encerrada.');
      if (parsed.success) {
        const changed =
          row.area !== parsed.data.area ||
          JSON.stringify(row.subjects) !== JSON.stringify(parsed.data.topics);
        row.area = parsed.data.area;
        row.subjects = parsed.data.topics;
        row.profileCollectedAt ??= now();
        if (changed && row.source) {
          row.source.revision++;
          row.approval = null;
          row.reviewHash = null;
          row.translations = {};
          row.publishedAt = null;
        }
      }
      row.received = true;
      row.receiptHash = receipt.sha256;
      return {
        exportId: receipt.exportId,
        sha256: receipt.sha256,
        profileSource: parsed.success ? 'participant-vila' : 'legacy-receipt',
      };
    });
  }
  event(id: string, actor: string, kind: string, detail: unknown) {
    this.db
      .prepare('INSERT INTO events(case_id,actor,kind,at,detail) VALUES (?,?,?,?,?)')
      .run(id, actor, kind, now(), JSON.stringify(detail));
  }
  events(id: string) {
    this.get(id);
    return this.db
      .prepare('SELECT actor,kind,at,detail FROM events WHERE case_id=? ORDER BY id')
      .all(id)
      .map((row) => ({
        actor: String(row.actor),
        kind: String(row.kind),
        at: String(row.at),
        detail: JSON.parse(String(row.detail)) as unknown,
      }));
  }
  mutate(
    id: string,
    actor: string,
    kind: string,
    operation: (item: Participation) => unknown
  ): Participation {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const item = this.get(id);
      const detail = operation(item);
      item.revision++;
      item.updatedAt = now();
      this.db
        .prepare('UPDATE cases SET token_hash=?,data=? WHERE id=?')
        .run(item.tokenHash, JSON.stringify(item), id);
      this.event(id, actor, kind, detail ?? {});
      this.db.exec('COMMIT');
      return item;
    } catch (error) {
      this.db.exec('ROLLBACK');
      throw error;
    }
  }
  invitation(raw: string): InvitationView {
    const item = this.fromToken(raw);
    return {
      name: item.name,
      locale: item.locale,
      reason: item.reason,
      state: item.state,
      amount: currentAmount(item),
      revision: item.revision,
      coverInterest: item.coverInterest,
      publicId: item.paidAt ? item.publicId : null,
      telegramUrl: item.paidAt && !item.closedAt ? item.telegramUrl : null,
    };
  }
  inviteAction(raw: string, action: string, revision: number): InvitationView {
    const current = this.fromToken(raw);
    this.mutate(current.id, 'participant', `invitation-${action}`, (item) => {
      if (item.revision !== revision)
        throw new Error('O convite foi atualizado. Recarregue antes de continuar.');
      if (action === 'cover') {
        item.coverInterest = true;
        return { interest: true };
      }
      if (action === 'open' && item.state === 'sealed') item.state = 'opened';
      else if (action === 'introduce' && item.state === 'opened') item.state = 'introduced';
      // Older open invitations may still have the previous client loaded.
      else if (action === 'offer' && ['opened', 'introduced'].includes(item.state))
        item.state = 'offered';
      else if (action === 'decline' && item.state === 'offered') {
        if (item.offerIndex < 2) item.offerIndex++;
        else item.state = 'declined';
      } else if (action === 'accept' && item.state === 'offered') {
        item.state = 'accepted';
        item.acceptedAmount = currentAmount(item);
      } else throw new Error('Esta ação não está disponível no estado atual do convite.');
      return { state: item.state, amount: currentAmount(item) };
    });
    return this.invitation(raw);
  }
  confirmPayment(id: string, reference: string): Participation {
    if (reference.trim().length < 4 || reference.length > 200)
      throw new Error('Informe a referência conferida do recebimento.');
    return this.mutate(id, 'operator', 'payment-confirmed', (item) => {
      if (item.state !== 'accepted' || !item.acceptedAmount)
        throw new Error('A pessoa precisa aceitar uma condição antes da confirmação.');
      item.paidAt = now();
      item.paymentReference = reference.trim();
      item.state = 'paid';
      item.publicId = token();
      return { amount: item.acceptedAmount, reference: item.paymentReference };
    });
  }
  rotateInvitation(id: string): string {
    const raw = token();
    this.mutate(id, 'operator', 'invitation-link-replaced', (item) => {
      item.tokenHash = hash(raw);
      return { previousLinkRevoked: true };
    });
    return raw;
  }
  saveSource(id: string, input: unknown): Participation {
    const text = textSchema.parse(input);
    return this.mutate(id, 'editor', 'source-revised', (item) => {
      if (item.closedAt) throw new Error('Participação encerrada.');
      if (!item.received || !item.paidAt)
        throw new Error('Receba os materiais da Vila antes de preparar a matéria.');
      if (item.profileCollectedAt === null)
        throw new Error(
          'Área de atuação e assuntos precisam ser respondidos pelo participante antes da matéria.'
        );
      item.source = { ...text, revision: (item.source?.revision ?? 0) + 1 };
      item.approval = null;
      item.reviewHash = null;
      item.translations = {};
      item.publishedAt = null;
      return { sourceRevision: item.source.revision, locale: item.locale };
    });
  }
  reviewLink(id: string): string {
    const raw = token();
    this.mutate(id, 'editor', 'review-requested', (item) => {
      if (!item.source || !item.received)
        throw new Error('Prepare a matéria antes de enviar para aprovação.');
      item.reviewHash = hash(raw);
      return { revision: item.source.revision };
    });
    return raw;
  }
  approve(raw: string, revision: number, decision: string, comment: string): Participation {
    const current = this.fromReview(raw);
    return this.mutate(current.id, 'participant', 'source-review', (item) => {
      if (!item.source || item.source.revision !== revision)
        throw new Error('A versão mudou. Peça o novo link de revisão à equipe.');
      if (decision === 'changes') {
        if (comment.trim().length < 3) throw new Error('Descreva o ajuste solicitado.');
        item.approval = null;
        item.publishedAt = null;
        return { decision, comment: comment.slice(0, 4000), revision };
      }
      if (decision !== 'approve') throw new Error('Decisão inválida.');
      item.approval = {
        revision,
        actor: 'participant-review-link',
        at: now(),
        language: item.locale,
      };
      item.translations[item.locale] = {
        ...item.source,
        sourceRevision: revision,
        reviewed: true,
        reviewer: 'participant-source-approval',
      };
      return { decision, revision, locale: item.locale };
    });
  }
  translate(id: string, locale: Locale, input: unknown, reviewed: boolean): Participation {
    const text = textSchema.parse(input);
    return this.mutate(id, 'editor', 'translation-revised', (item) => {
      if (!item.source || item.approval?.revision !== item.source.revision)
        throw new Error('Aprove a fonte antes de preparar as traduções.');
      if (locale === item.locale)
        throw new Error('A versão-fonte é alterada na redação e precisa de nova aprovação.');
      item.translations[locale] = {
        ...text,
        revision: (item.translations[locale]?.revision ?? 0) + 1,
        sourceRevision: item.source.revision,
        reviewed,
        reviewer: reviewed ? 'editor-local-session' : null,
      };
      item.publishedAt = null;
      return { locale, reviewed, sourceRevision: item.source.revision };
    });
  }
  published(): PublicArticle[] {
    return this.list()
      .filter((item) => item.publishedAt && publicationBlockers(item).length === 0)
      .map((item) => this.publicProjection(item));
  }
  publicProjection(item: Participation): PublicArticle {
    const versions: PublicArticle['versions'] = {};
    for (const locale of locales) {
      const value = item.translations[locale];
      if (value?.reviewed)
        versions[locale] = {
          title: value.title,
          summary: value.summary,
          body: '',
          caption: value.caption,
          revision: value.revision,
        };
    }
    return {
      id: item.publicId!,
      title: item.source?.title ?? '',
      name: item.name,
      area: item.area,
      subjects: item.subjects,
      versions,
      publishedAt: item.publishedAt!,
      profileAllowed: item.profileAllowed,
      contact: item.contactAllowed && /^https:\/\//.test(item.contact) ? item.contact : null,
      demo: this.settings().demo,
      photoCredit: item.photo?.credit ?? null,
    };
  }
  close() {
    this.db.close();
  }
}
