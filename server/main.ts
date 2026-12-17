import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import { readFile, writeFile, mkdir, stat, realpath, readdir, cp } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawn } from 'node:child_process';
import { publicFallback } from './public-html';
import { linkPreview, previewImage, renderPreview } from './link-preview';
import { z } from 'zod';
import { Store, hash, token, now } from './store';
import { generatePdfs, presenceCard, editionPdf } from './pdf';
import { vila } from './vila';
import { batchCsv } from '../src/domain/batch';
import {
  locales,
  localeSchema,
  publicationBlockers,
  invitationLetterSchema,
  type Participation,
  type EditorialPhoto,
} from '../src/domain/model';

export interface SiteOptions {
  dataDir?: string;
  outDir?: string;
  whatsapp?: string;
  publicOrigin?: string;
  allowedOrigins?: string[];
  publicOnly?: boolean;
  mode?: 'live' | 'demo';
}
function httpsOrigin(value: string) {
  const url = new URL(value);
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash
  )
    throw new Error('Configure um endereço HTTPS sem caminho em OZQARA_PUBLIC_ORIGIN.');
  return url.origin;
}
const mutationSchema = z.object({
  action: z.enum(['open', 'introduce', 'offer', 'decline', 'accept', 'cover']),
  revision: z.number().int().positive(),
});
const string = (value: unknown) => z.string().parse(value);
const mime: Record<string, string> = {
  '.webp': 'image/webp',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};
const f02Schema = z
  .object({
    id: z.string(),
    state: z.literal('captured'),
    format: z.literal('F02'),
    receipts: z.array(z.unknown()).min(1),
    blockers: z.array(z.unknown()).length(0),
    answers: z.record(z.string(), z.unknown()),
  })
  .passthrough();

export function createSite(options: SiteOptions = {}) {
  const publicOrigin = options.publicOrigin ? httpsOrigin(options.publicOrigin) : undefined;
  const extraOrigins = (options.allowedOrigins ?? []).map(httpsOrigin);
  if (options.publicOnly && !publicOrigin)
    throw new Error('O servidor público exige OZQARA_PUBLIC_ORIGIN.');
  const root = path.resolve(options.dataDir ?? process.env.OZQARA_DATA_DIR ?? 'private');
  const out = path.resolve(options.outDir ?? 'out');
  const store = new Store(root);
  if (options.mode) {
    if (options.mode === 'live' && store.settings().demo && store.list().length) {
      store.db.close();
      throw new Error(
        'Use um banco vazio para produção; os dados de demonstração devem ficar separados.'
      );
    }
    store.db
      .prepare('INSERT OR REPLACE INTO settings(key,value) VALUES(?,?)')
      .run('mode', options.mode);
  }
  const sessions = new Map<string, { csrf: string; expires: number }>();
  const limits = new Map<string, { count: number; until: number }>();
  const whatsapp = (options.whatsapp ?? process.env.OZQARA_WHATSAPP ?? '').replace(/\D/g, '');
  const server = http.createServer(async (req, res) => {
    const port = (server.address() as { port: number } | null)?.port ?? 3100;
    const localOrigin = `http://127.0.0.1:${port}`;
    const base = publicOrigin ?? localOrigin;
    const allowed = new Set([`127.0.0.1:${port}`, `localhost:${port}`]);
    if (publicOrigin) allowed.add(new URL(publicOrigin).host);
    const origins = new Set([base, ...extraOrigins]);
    if (!options.publicOnly) {
      origins.add(localOrigin);
      origins.add(`http://localhost:${port}`);
    }
    const nonce = randomBytes(16).toString('base64');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'self'; script-src 'self' 'nonce-${nonce}'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; frame-src 'self' blob:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self' https://wa.me`
    );
    const send = (data: unknown, status = 200) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify(data));
    };
    const binary = (data: Uint8Array, type: string, disposition?: string) => {
      res.setHeader('Content-Type', type);
      if (disposition) res.setHeader('Content-Disposition', disposition);
      res.end(data);
    };
    try {
      if (!allowed.has(req.headers.host ?? '')) return send({ error: 'Endereço inválido.' }, 403);
      const url = new URL(req.url ?? '/', base);
      const decodedPath = decodeURIComponent(url.pathname);
      if (
        options.publicOnly &&
        (/^\/(operacao|validacao)(\/|$)/.test(decodedPath) ||
          /^\/api\/operator(\/|$)/.test(decodedPath))
      )
        return send({ error: 'Recurso não encontrado.' }, 404);
      if (
        !options.publicOnly ||
        store.settings().demo ||
        /^\/(api|convite|revisao)(\/|$)/.test(decodedPath)
      )
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
      const route = url.pathname.split('/').filter(Boolean);
      if (url.pathname === '/api/health')
        return send({
          ok: true,
          service: 'ozqara-site',
          mode: options.publicOnly ? 'public' : 'local',
        });
      if (url.pathname === '/robots.txt') {
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        return res.end(
          options.publicOnly && !store.settings().demo
            ? 'User-agent: WhatsApp\nUser-agent: facebookexternalhit\nUser-agent: Facebot\nAllow: /convite/\nAllow: /social/\nDisallow: /api/\nDisallow: /revisao/\nDisallow: /operacao/\nDisallow: /validacao/\n\nUser-agent: *\nDisallow: /api/\nDisallow: /convite/\nDisallow: /social/\nDisallow: /revisao/\nDisallow: /operacao/\nDisallow: /validacao/\n'
            : 'User-agent: *\nDisallow: /\n'
        );
      }
      if (route[0] === 'social') {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        if (req.method !== 'GET' && req.method !== 'HEAD')
          return send({ error: 'Método não permitido.' }, 405);
        const image = previewImage(store, decodedPath);
        if (!image) return send({ error: 'Imagem não encontrada.' }, 404);
        try {
          const bytes = await renderPreview(root, image);
          res.setHeader(
            'Cache-Control',
            image.personal ? 'public, max-age=300, must-revalidate' : 'public, max-age=86400'
          );
          res.setHeader('Content-Type', 'image/png');
          res.setHeader('Content-Length', bytes.length);
          if (req.method === 'HEAD') return res.end();
          return res.end(bytes);
        } catch {
          res.setHeader('Retry-After', '30');
          return send({ error: 'A prévia está indisponível. Tente novamente.' }, 503);
        }
      }
      if (url.pathname.startsWith('/api/')) {
        const key = req.socket.remoteAddress ?? 'local';
        const current = limits.get(key);
        const at = Date.now();
        if (!current || current.until < at) limits.set(key, { count: 1, until: at + 60000 });
        else if (++current.count > 600)
          return send({ error: 'Muitos pedidos. Aguarde um minuto.' }, 429);
        if (req.method !== 'GET' && req.method !== 'POST')
          return send({ error: 'Método não permitido.' }, 405);
        if (req.method === 'POST' && !origins.has(req.headers.origin ?? ''))
          return send({ error: 'Origem não permitida.' }, 403);
        if (url.pathname === '/api/operator/bootstrap' && req.method === 'GET') {
          if (req.headers['sec-fetch-site'] === 'cross-site')
            return send({ error: 'Abra o console pelo endereço local.' }, 403);
          const id = token();
          const csrf = token();
          sessions.set(id, { csrf, expires: at + 8 * 3600000 });
          res.setHeader(
            'Set-Cookie',
            `ozqara_operator=${id}; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800`
          );
          return send({ csrf, demo: store.settings().demo });
        }
        const operator = route[1] === 'operator';
        if (operator) {
          const cookie = req.headers.cookie?.match(/(?:^|;\s*)ozqara_operator=([^;]+)/)?.[1];
          const session = cookie ? sessions.get(cookie) : undefined;
          if (
            !session ||
            session.expires < at ||
            (req.method === 'POST' && req.headers['x-ozqara-csrf'] !== session.csrf)
          )
            return send({ error: 'Sessão local encerrada. Reabra o console.' }, 401);
        }
        const data =
          req.method === 'POST'
            ? await readJson(req, operator && route[2] === 'batches' ? 4_000_000 : 400_000)
            : {};
        if (operator && url.pathname === '/api/operator/demo' && req.method === 'GET') {
          if (!store.settings().demo) throw new Error('Demonstração desativada.');
          return send(JSON.parse(await readFile(path.join(root, 'demo-links.json'), 'utf8')));
        }
        if (url.pathname === '/api/config' && req.method === 'GET')
          return send({
            demo: store.settings().demo,
            whatsappConfigured: whatsapp.length >= 8,
            editionTitle: 'Além do que se vê',
          });
        if (url.pathname === '/api/catalog' && req.method === 'GET')
          return send({ articles: store.published() });
        if (url.pathname === '/api/edition/pdf' && req.method === 'GET') {
          const items = store
            .list()
            .filter((item) => item.publishedAt && publicationBlockers(item).length === 0);
          if (!items.length) throw new Error('A edição ainda está em preparação.');
          const locale = localeSchema.parse(url.searchParams.get('lang') ?? 'en');
          return binary(
            await editionPdf(root, items, locale, store.settings().demo),
            'application/pdf',
            `inline; filename="ozqara-edicao-01-${locale}.pdf"`
          );
        }
        if (route[1] === 'invitations' && route[2]) {
          const raw = route[2];
          const item = store.fromToken(raw);
          if (!route[3] && req.method === 'GET') return send(store.invitation(raw));
          if (route[3] === 'visit' && req.method === 'POST') {
            if (
              data.visible === true &&
              data.preview !== true &&
              !/bot|spider|crawler|facebookexternalhit|whatsapp|preview/i.test(
                req.headers['user-agent'] ?? ''
              )
            )
              store.outreach.visit(raw);
            return send({ ok: true });
          }
          if (route[3] === 'action' && req.method === 'POST') {
            if (data.preview === true)
              return send(
                { error: 'A prévia é somente para conferência e não altera o convite.' },
                400
              );
            const action = mutationSchema.parse(data);
            const result = store.inviteAction(raw, action.action, action.revision);
            if (
              data.preview !== true &&
              !/bot|spider|crawler|facebookexternalhit|whatsapp|preview/i.test(
                req.headers['user-agent'] ?? ''
              )
            )
              store.outreach.progress(raw);
            return send(result);
          }
          if (route[3] === 'whatsapp' && req.method === 'GET') {
            if (!['accepted', 'paid'].includes(item.state))
              throw new Error('Aceite a proposta antes de combinar o pagamento.');
            const message = `Olá, equipe OZQARA. Sou ${item.name}. Aceitei a participação de €${item.acceptedAmount}. Referência ${item.id.slice(0, 10)}. Podemos combinar o pagamento por transferência bancária ou Pix?`;
            return send({
              message,
              url:
                whatsapp.length >= 8
                  ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(message)}`
                  : null,
            });
          }
          if (route[3] === 'card' && req.method === 'GET') {
            if (!item.paidAt || !item.publicId)
              throw new Error('O cartão fica disponível após a confirmação do pagamento.');
            return binary(
              await presenceCard(item, base),
              'application/pdf',
              'attachment; filename="ozqara-presenca.pdf"'
            );
          }
        }
        if (route[1] === 'stories' && route[2] && req.method === 'GET') {
          const item = store.fromPublic(route[2]);
          const published = !!item.publishedAt && publicationBlockers(item).length === 0;
          if (route[3] === 'photo') {
            if (!published) throw new Error('A matéria ainda não foi lançada.');
            return binary(await photoBytes(root, item), 'image/jpeg');
          }
          if (route[3] === 'pdf') {
            if (!published) throw new Error('A matéria ainda não foi lançada.');
            const locale = localeSchema.parse(url.searchParams.get('lang') ?? 'en');
            const folder = path.join(root, 'published', item.publicId!);
            const manifest = JSON.parse(
              await readFile(path.join(folder, 'manifest.json'), 'utf8')
            ) as { fingerprint: string; files: Record<string, { file: string; sha256: string }> };
            const file = manifest.files[locale];
            if (
              !file ||
              manifest.fingerprint !== hash(JSON.stringify(item.translations)) ||
              !/^(pt|en|fr)-\d+-\d+\.pdf$/.test(file.file)
            )
              throw new Error('PDF indisponível no momento.');
            const bytes = await readFile(path.join(folder, file.file));
            if (hash(bytes) !== file.sha256)
              throw new Error('A integridade do PDF precisa de conferência.');
            return binary(bytes, 'application/pdf', `inline; filename="ozqara-${locale}.pdf"`);
          }
          return send(
            published
              ? { status: 'published', article: store.publicProjection(item) }
              : { status: 'waiting', name: item.publicNameAllowed ? item.name : null }
          );
        }
        if (route[1] === 'review' && route[2]) {
          const item = store.fromReview(route[2]);
          if (!item.source) throw new Error('Matéria indisponível.');
          if (req.method === 'GET' && route[3] === 'photo')
            return binary(await photoBytes(root, item), 'image/jpeg');
          if (req.method === 'GET')
            return send({
              name: item.name,
              locale: item.locale,
              source: item.source,
              approved: item.approval?.revision === item.source.revision,
              photoCredit: item.photo?.credit ?? null,
            });
          const review = z
            .object({
              decision: z.enum(['approve', 'changes']),
              revision: z.number().int(),
              comment: z.string().max(4000).default(''),
            })
            .parse(data);
          store.approve(route[2], review.revision, review.decision, review.comment);
          return send({ ok: true });
        }
        if (operator && route[2] === 'outreach-metrics' && req.method === 'GET') {
          const locale = url.searchParams.get('locale');
          return send({
            metrics: store.outreach.metrics(locale ? localeSchema.parse(locale) : undefined),
          });
        }
        if (operator && route[2] === 'batches') {
          if (req.method === 'POST' && !route[3]) return send(store.createBatch(data, base), 201);
          if (req.method === 'GET' && !route[3]) return send({ batches: store.batches() });
          if (req.method === 'GET' && route[3]) {
            const batch = store.batch(route[3], base);
            if (route[4] === 'csv')
              return binary(
                Buffer.from(batchCsv(batch), 'utf8'),
                'text/csv; charset=utf-8',
                `attachment; filename="ozqara-convites-${batch.id}.csv"`
              );
            if (!route[4]) return send(batch);
          }
          return send({ error: 'Rota de lote inválida.' }, 404);
        }
        if (operator && route[2] === 'cases' && !route[3]) {
          if (req.method === 'GET')
            return send({ items: store.list(), demo: store.settings().demo });
          const created = store.create(data);
          return send(
            { item: created.item, inviteUrl: `${base}/convite/?c=${created.inviteToken}` },
            201
          );
        }
        if (operator && route[2] === 'cases' && route[3]) {
          const id = route[3];
          const action = route[4];
          const item = store.get(id);
          if (action === 'outreach' && !route[5]) {
            if (req.method === 'GET') return send({ message: store.outreach.get(id, base) });
            return send({
              message: store.outreach.prepare(
                id,
                data,
                base,
                data.existingToken === undefined
                  ? undefined
                  : z
                      .string()
                      .regex(/^[a-zA-Z0-9_-]{10,80}$/)
                      .parse(data.existingToken)
              ),
            });
          }
          if (action === 'outreach' && route[5] === 'sent' && req.method === 'POST')
            return send({
              message: store.outreach.markSent(id, z.string().parse(data.messageId), base),
            });
          if (req.method === 'GET' && !action)
            return send({ item, blockers: publicationBlockers(item), events: store.events(id) });
          if (req.method === 'GET' && action === 'vila') {
            if (!item.vilaCaseId) throw new Error('Crie o caso da Vila primeiro.');
            return send(await vila(root, 'detail', { id: item.vilaCaseId }));
          }
          if (req.method === 'POST') {
            if (action === 'invitation-copy') {
              const reason = invitationLetterSchema.parse(data.reason);
              return send({
                item: store.mutate(id, 'operator', 'invitation-copy-updated', (row) => {
                  row.reason = reason;
                  return { characters: reason.length, linkPreserved: true };
                }),
              });
            }
            if (action === 'photo') {
              if (!item.received || !item.vilaCaseId || item.closedAt)
                throw new Error('Receba uma coleta válida antes de selecionar a fotografia.');
              const photo = await vila<EditorialPhoto>(root, 'photo', {
                id: item.vilaCaseId,
                material: z
                  .string()
                  .regex(/^[a-f0-9]{32}$/)
                  .parse(data.material),
              });
              return send({
                item: store.mutate(id, 'editor', 'editorial-photo-selected', (row) => {
                  row.photo = photo;
                  row.approval = null;
                  row.reviewHash = null;
                  row.translations = {};
                  row.publishedAt = null;
                  if (row.source) row.source.revision++;
                  return { material: photo.materialId, sha256: photo.sha256 };
                }),
              });
            }
            if (action === 'invite-link')
              return send({ inviteUrl: `${base}/convite/?c=${store.rotateInvitation(id)}` });
            if (action === 'payment')
              return send({ item: store.confirmPayment(id, string(data.reference)) });
            if (action === 'group') {
              const telegramUrl = z.url().parse(data.url);
              if (!/^https:\/\/t\.me\/(\+|joinchat\/)[a-zA-Z0-9_-]+$/.test(telegramUrl))
                throw new Error('Use um convite de grupo privado do Telegram.');
              return send({
                item: store.mutate(id, 'operator', 'telegram-linked', (row) => {
                  if (!row.paidAt || row.closedAt) throw new Error('Acesso indisponível.');
                  row.telegramUrl = telegramUrl;
                  return { url: telegramUrl };
                }),
              });
            }
            if (action === 'vila-create') {
              if (!item.paidAt) throw new Error('Confirme o pagamento primeiro.');
              if (!store.settings().demo && string(data.privacyNotice).trim().length < 30)
                throw new Error('Configure o aviso real de privacidade da coleta.');
              const result = await vila<{ id: string }>(root, 'create', {
                reference: id,
                name: item.name,
                locale: item.locale,
                demo: store.settings().demo,
                privacyNotice: data.privacyNotice ?? '',
              });
              return send({
                item: store.mutate(id, 'operator', 'vila-created', (row) => {
                  row.vilaCaseId = result.id;
                  return { vilaCaseId: result.id };
                }),
              });
            }
            if (action === 'demo-capture') {
              if (!store.settings().demo || !item.vilaCaseId)
                throw new Error('Ensaio indisponível.');
              await vila(root, 'demo-capture', { id: item.vilaCaseId });
            }
            if (action === 'vila-import' || action === 'demo-capture') {
              if (!item.vilaCaseId || !item.paidAt)
                throw new Error('Vincule a participação à Vila.');
              const exported = await vila<{ case: unknown; sha256: string; exportId: string }>(
                root,
                'export',
                { id: item.vilaCaseId }
              );
              const payload = f02Schema.parse(exported.case);
              if (payload.id !== item.vilaCaseId)
                throw new Error('O pacote pertence a outra participação.');
              const receipts = path.join(root, 'receipts');
              await mkdir(receipts, { recursive: true });
              await writeFile(path.join(receipts, `${id}.json`), JSON.stringify(exported));
              return send({
                item: store.receiveProfile(id, payload.answers, exported),
              });
            }
            if (action === 'source') return send({ item: store.saveSource(id, data) });
            if (action === 'review-link')
              return send({ reviewUrl: `${base}/revisao/?r=${store.reviewLink(id)}` });
            if (action === 'translation')
              return send({
                item: store.translate(
                  id,
                  localeSchema.parse(data.locale),
                  data,
                  z.boolean().parse(data.reviewed)
                ),
              });
            if (action === 'permissions') {
              const consent = z
                .object({
                  publicNameAllowed: z.boolean(),
                  profileAllowed: z.boolean(),
                  contactAllowed: z.boolean(),
                  contact: z.string().max(300),
                  evidence: z.string().trim().min(10).max(2000),
                })
                .parse(data);
              if (consent.contact && !/^https:\/\//.test(consent.contact))
                throw new Error('Contato público deve ser um endereço HTTPS.');
              return send({
                item: store.mutate(id, 'operator', 'public-permissions-recorded', (row) => {
                  if (!row.received) throw new Error('Receba as autorizações da Vila primeiro.');
                  Object.assign(row, {
                    publicNameAllowed: consent.publicNameAllowed,
                    profileAllowed: consent.profileAllowed,
                    contactAllowed: consent.contactAllowed,
                    contact: consent.contact,
                  });
                  if (!consent.publicNameAllowed) row.publishedAt = null;
                  return consent;
                }),
              });
            }
            if (action === 'publish') {
              if (item.closedAt) throw new Error('Participação encerrada.');
              const blockers = publicationBlockers(item);
              if (blockers.length) throw new Error(blockers.join(' '));
              const fingerprint = hash(JSON.stringify(item));
              await generatePdfs(root, item, store.settings().demo);
              return send({
                item: store.mutate(id, 'editor', 'published', (row) => {
                  if (hash(JSON.stringify(row)) !== fingerprint || publicationBlockers(row).length)
                    throw new Error(
                      'A matéria mudou durante a geração. Confira antes de publicar.'
                    );
                  row.publishedAt = now();
                  return { publicId: row.publicId, locales };
                }),
              });
            }
            if (action === 'archive') {
              if (!item.publishedAt || data.editionCompleted !== true)
                throw new Error('Confirme a conclusão da edição antes do arquivo final.');
              const proof = await archive(root, item, store.events(id));
              return send({
                item: store.mutate(id, 'operator', 'archive-verified', (row) => {
                  row.archiveAt = now();
                  return proof;
                }),
                proof,
              });
            }
            if (action === 'close') {
              const close = z
                .object({
                  mode: z.enum(['archived', 'deleted']),
                  independentBackup: z.literal(true),
                  cutoffNotified: z.literal(true),
                  evidence: z.string().trim().min(15).max(2000),
                })
                .parse(data);
              const closed = store.mutate(id, 'operator', 'group-closure-recorded', (row) => {
                if (!row.archiveAt || !row.publishedAt)
                  throw new Error(
                    'Gere e confira o arquivo final antes de registrar o encerramento.'
                  );
                row.closedAt = now();
                row.closeMode = close.mode;
                return close;
              });
              await archive(root, closed, store.events(id));
              return send({ item: closed });
            }
          }
        }
        return send({ error: 'Recurso não encontrado.' }, 404);
      }
      if (req.method !== 'GET' && req.method !== 'HEAD')
        return send({ error: 'Método não permitido.' }, 405);
      let decoded = decodeURIComponent(url.pathname);
      if (/^\/edicoes\/edicao-01\/?$/.test(decoded)) decoded = '/edicao/';
      else if (/^\/edicoes\/edicao-01\/[a-zA-Z0-9_-]+\/?$/.test(decoded)) decoded = '/materia/';
      else if (/^\/pessoas\/[a-zA-Z0-9_-]+\/?$/.test(decoded)) decoded = '/pessoa/';
      else if (/^\/assuntos\/[^/]+\/?$/.test(decoded)) decoded = '/assunto/';
      let filename = path.resolve(out, `.${decoded}`);
      if (!filename.startsWith(out + path.sep) && filename !== out)
        return send({ error: 'Caminho inválido.' }, 404);
      if (existsSync(filename) && (await stat(filename)).isDirectory())
        filename = path.join(filename, 'index.html');
      if (!existsSync(filename)) {
        filename = path.join(out, '404.html');
        res.statusCode = 404;
      }
      if (!existsSync(filename))
        return send({ error: 'Execute pnpm build antes de abrir o site.' }, 503);
      if (!(await realpath(filename)).startsWith(out + path.sep))
        return send({ error: 'Caminho inválido.' }, 404);
      const type = mime[path.extname(filename)] ?? 'application/octet-stream';
      let bytes = await readFile(filename);
      if (type.startsWith('text/html'))
        bytes = Buffer.from(
          bytes
            .toString('utf8')
            .replace(
              '<head>',
              `<head>${linkPreview(store, url, base, req.headers['accept-language'] ?? '')}`
            )
            .replace(/<script\b/g, `<script nonce="${nonce}"`)
            .replace(
              '<noscript id="public-reading"></noscript>',
              publicFallback(store, url, req.headers['accept-language'] ?? '')
            )
        );
      if (decoded.startsWith('/_next/static/'))
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.setHeader('Content-Type', type);
      if (req.method === 'HEAD') return res.end();
      return res.end(bytes);
    } catch (error) {
      if (!res.headersSent)
        send(
          {
            error:
              error instanceof z.ZodError
                ? 'Confira os campos obrigatórios e os formatos informados.'
                : error instanceof Error
                  ? error.message.slice(0, 1000)
                  : 'Pedido inválido.',
          },
          400
        );
      else res.end();
    }
  });
  return { server, store };
}
async function photoBytes(root: string, item: Participation) {
  if (!item.photo || !/^[a-f0-9]{32}\.jpg$/.test(item.photo.file))
    throw new Error('Fotografia indisponível.');
  const bytes = await readFile(path.join(root, 'vila', 'site-photos', item.photo.file));
  if (hash(bytes) !== item.photo.sha256)
    throw new Error('A integridade da foto precisa de conferência.');
  return bytes;
}
async function readJson(req: IncomingMessage, limit = 400_000): Promise<Record<string, unknown>> {
  if (!req.headers['content-type']?.startsWith('application/json'))
    throw new Error('Envie conteúdo JSON.');
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > limit) throw new Error('Pedido maior que o limite.');
    chunks.push(chunk as Buffer);
  }
  return z
    .record(z.string(), z.unknown())
    .parse(JSON.parse(Buffer.concat(chunks).toString('utf8')));
}
async function archive(root: string, item: Participation, events: unknown) {
  const folder = path.join(root, 'archives', item.id, Date.now().toString());
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, 'participation.json'), JSON.stringify(item, null, 2));
  await writeFile(path.join(folder, 'events.json'), JSON.stringify(events, null, 2));
  if (item.publicId)
    await cp(path.join(root, 'published', item.publicId), path.join(folder, 'pdfs'), {
      recursive: true,
    });
  const receiptPath = path.join(root, 'receipts', `${item.id}.json`);
  let receipt = JSON.parse(await readFile(receiptPath, 'utf8')) as { exportId: string };
  await cp(receiptPath, path.join(folder, 'initial-receipt.json'));
  if (item.vilaCaseId) {
    await vila(root, 'pause', { id: item.vilaCaseId });
    receipt = await vila<{ exportId: string }>(root, 'export', { id: item.vilaCaseId });
  }
  if (!/^[a-f0-9]{32}$/.test(receipt.exportId)) throw new Error('Referência F02 inválida.');
  await cp(path.join(root, 'vila', 'exports', receipt.exportId), path.join(folder, 'f02'), {
    recursive: true,
  });
  const files: Record<string, string> = {};
  async function walk(directory: string) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) throw new Error('Link simbólico não permitido no arquivo.');
      if (entry.isDirectory()) await walk(file);
      else files[path.relative(folder, file).replaceAll('\\', '/')] = hash(await readFile(file));
    }
  }
  await walk(folder);
  await writeFile(path.join(folder, 'manifest.json'), JSON.stringify(files, null, 2));
  const restore = path.join(root, 'restore-check', item.id);
  await mkdir(path.dirname(restore), { recursive: true });
  await cp(folder, restore, { recursive: true });
  for (const [file, digest] of Object.entries(files))
    if (hash(await readFile(path.join(restore, file))) !== digest)
      throw new Error('A recuperação do arquivo não passou na conferência.');
  return {
    files: Object.keys(files).length,
    restored: true,
    manifestHash: hash(JSON.stringify(files)),
    independentBackupRequired: true,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local');
  const port = Number(process.env.PORT ?? 3100);
  const publicOrigin = process.env.OZQARA_PUBLIC_ORIGIN;
  const mode = process.env.OZQARA_MODE;
  if (mode !== undefined && mode !== 'live' && mode !== 'demo')
    throw new Error('OZQARA_MODE deve ser live ou demo.');
  if (process.env.NODE_ENV === 'production' && (!publicOrigin || mode !== 'live'))
    throw new Error('Produção exige OZQARA_PUBLIC_ORIGIN e OZQARA_MODE=live.');
  const options: SiteOptions = {
    ...(publicOrigin ? { publicOrigin } : {}),
    ...(mode ? { mode } : {}),
    allowedOrigins: (process.env.OZQARA_ALLOWED_ORIGINS ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter(Boolean),
  };
  const { server, store } = createSite({ ...options, publicOnly: !!publicOrigin });
  const privateSite = publicOrigin ? createSite(options) : undefined;
  const operatorPort = Number(process.env.OZQARA_OPERATOR_PORT ?? port + 1);
  if (privateSite && operatorPort === port)
    throw new Error('Use portas diferentes para o site e o console.');
  privateSite?.server.listen(operatorPort, '127.0.0.1', () =>
    console.log(`Operação privada: http://127.0.0.1:${operatorPort}/operacao/`)
  );
  const shutdown = () => {
    server.close(() => store.db.close());
    privateSite?.server.close(() => privateSite.store.db.close());
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
  if (process.env.OZQARA_START_VILA !== '0') {
    const child = spawn(
      process.env.OZQARA_PYTHON || 'python',
      [
        '-X',
        'utf8',
        'integrations/run_vila.py',
        '--root',
        path.resolve(process.env.OZQARA_DATA_DIR ?? 'private', 'vila'),
        '--port',
        String(port + 2),
      ],
      { windowsHide: true, stdio: ['ignore', 'inherit', 'inherit'] }
    );
    child.on('error', () =>
      console.error('Vila local indisponível. Confira Python e as dependências.')
    );
    server.on('close', () => child.kill());
    process.on('exit', () => child.kill());
    process.on('SIGTERM', () => {
      child.kill();
      server.close();
    });
    process.on('SIGINT', () => {
      child.kill();
      server.close();
    });
  }
  server.listen(port, '127.0.0.1', () =>
    console.log(
      publicOrigin
        ? `OZQARA pública: ${publicOrigin}; origem em http://127.0.0.1:${port}`
        : `OZQARA local: http://127.0.0.1:${port}\nOperação: http://127.0.0.1:${port}/operacao/`
    )
  );
}
