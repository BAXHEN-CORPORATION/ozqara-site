import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, readFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { PDFDocument } from 'pdf-lib';
import { execFileSync } from 'node:child_process';
import { articlePdf, editionPdf } from '../server/pdf';
import { createSite } from '../server/main';
import { resolveLocale, type InvitationView, type Participation } from '../src/domain/model';
import { sample } from './fixtures';
import { preferredSiteLocale, languageUrl } from '../src/lib/site-language';

test('public language follows explicit choice, saved choice and browser preferences with English fallback', () => {
  assert.equal(preferredSiteLocale(null, ['pt-BR']), 'pt');
  assert.equal(preferredSiteLocale(null, ['fr-CA']), 'fr');
  assert.equal(preferredSiteLocale(null, ['de-DE', 'fr-FR']), 'fr');
  assert.equal(preferredSiteLocale(null, ['es-ES']), 'en');
  assert.equal(preferredSiteLocale(null, []), 'en');
  assert.equal(preferredSiteLocale(null, ['pt-PT'], 'fr'), 'fr');
  assert.equal(preferredSiteLocale(null, ['pt-PT'], 'invalid'), 'pt');
  assert.equal(preferredSiteLocale('pt-BR', ['fr-FR'], 'en'), 'pt');
  assert.equal(preferredSiteLocale('de-DE', ['fr-FR'], 'pt'), 'en');
  const link = new URL(
    languageUrl('/edicoes/?q=criação&lang=pt#conecte-se', 'fr'),
    'https://ozqara.test'
  );
  assert.equal(link.pathname, '/edicoes/');
  assert.equal(link.searchParams.get('q'), 'criação');
  assert.equal(link.searchParams.get('lang'), 'fr');
  assert.equal(link.hash, '#conecte-se');
});

test('browser preferences are independent from the participant and fall back to English', () => {
  assert.equal(resolveLocale(['pt-BR']), 'pt');
  assert.equal(resolveLocale(['pt-PT']), 'pt');
  assert.equal(resolveLocale(['fr-CA']), 'fr');
  assert.equal(resolveLocale(['en-GB']), 'en');
  assert.equal(resolveLocale(['de-DE', 'fr-FR', 'en']), 'fr');
  assert.equal(resolveLocale(['es-ES']), 'en');
  assert.equal(resolveLocale([]), 'en');
});

test('article PDF renders the authorized photograph as well as localized text', async () => {
  const bytes = execFileSync(
    'python',
    [
      '-c',
      "from PIL import Image; import io,sys; b=io.BytesIO(); Image.new('RGB',(120,160),'white').save(b,'JPEG'); sys.stdout.buffer.write(b.getvalue())",
    ],
    { windowsHide: true }
  );
  const without = await articlePdf({ ...sample.fr, revision: 1 }, 'fr', 'Personnage fictif', true);
  const withPhoto = await articlePdf(
    { ...sample.fr, revision: 1 },
    'fr',
    'Personnage fictif',
    true,
    { bytes, credit: 'Synthetic test fixture' }
  );
  assert.ok(withPhoto.length > without.length);
  assert.equal((await PDFDocument.load(withPhoto)).getTitle(), sample.fr.title);
});

test('durable invitation state, authorization, editorial approval, PDFs, archive and stable URL', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-'));
  const { server, store } = createSite({ dataDir: directory });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const base = `http://127.0.0.1:${address.port}`;
  try {
    const boot = await fetch(`${base}/api/operator/bootstrap`);
    const session = (await boot.json()) as { csrf: string };
    const cookie = boot.headers.get('set-cookie')!.split(';')[0]!;
    const request = async (route: string, body?: unknown, op = false) =>
      fetch(base + route, {
        method: body === undefined ? 'GET' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: base,
          ...(op ? { Cookie: cookie, 'X-Ozqara-Csrf': session.csrf } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    async function json<T>(route: string, body?: unknown, op = false): Promise<T> {
      const response = await request(route, body, op);
      const value = await response.json();
      assert.equal(response.status < 400, true, JSON.stringify(value));
      return value as T;
    }
    assert.equal((await request('/api/operator/cases')).status, 401);
    const hostile = await fetch(`${base}/api/operator/bootstrap`, {
      headers: { 'Sec-Fetch-Site': 'cross-site' },
    });
    assert.equal(hostile.status, 403);
    const created = await json<{ item: Participation; inviteUrl: string }>(
      '/api/operator/cases',
      {
        name: 'Pessoa fictícia',
        locale: 'pt',
      },
      true
    );
    const id = created.item.id;
    const raw = new URL(created.inviteUrl).searchParams.get('c')!;
    const route = `/api/invitations/${raw}`;
    let invitation = await json<InvitationView>(route);
    assert.equal(invitation.state, 'sealed');
    const previewRevision = invitation.revision;
    await json(route);
    assert.equal((await json<InvitationView>(route)).revision, previewRevision);
    assert.equal(
      (await request(`/api/operator/cases/${id}/payment`, { reference: 'not-yet' }, true)).status,
      400
    );
    for (const action of ['open', 'introduce'])
      invitation = await json<InvitationView>(route + '/action', {
        action,
        revision: invitation.revision,
      });
    assert.equal(invitation.state, 'introduced');
    assert.equal((await json<InvitationView>(route)).state, 'introduced');
    invitation = await json<InvitationView>(route + '/action', {
      action: 'offer',
      revision: invitation.revision,
    });
    assert.equal(invitation.amount, 147);
    assert.equal(JSON.stringify(invitation).includes('97'), false);
    assert.equal(JSON.stringify(invitation).includes('47'), true); // 147 is the current price.
    const staleRevision = invitation.revision;
    invitation = await json<InvitationView>(route + '/action', {
      action: 'decline',
      revision: invitation.revision,
    });
    assert.equal(invitation.amount, 97);
    assert.equal(
      (await request(route + '/action', { action: 'decline', revision: staleRevision })).status,
      400
    );
    invitation = await json<InvitationView>(route + '/action', {
      action: 'accept',
      revision: invitation.revision,
    });
    assert.equal(invitation.state, 'accepted');
    assert.equal(
      (await request(route + '/action', { action: 'decline', revision: invitation.revision }))
        .status,
      400
    );
    assert.equal((await request(route + '/card')).status, 400);
    const paid = await json<{ item: Participation }>(
      `/api/operator/cases/${id}/payment`,
      { reference: 'ENSAIO-SEM-TRANSFERENCIA' },
      true
    );
    const publicId = paid.item.publicId!;
    const waiting = await json<{ status: string; name: string | null }>(`/api/stories/${publicId}`);
    assert.equal(waiting.status, 'waiting');
    assert.equal(waiting.name, null);
    assert.equal(paid.item.received, false);
    const card = await request(route + '/card');
    assert.equal(card.headers.get('content-type'), 'application/pdf');
    assert.ok((await card.arrayBuffer()).byteLength > 1000);
    await json(`/api/operator/cases/${id}/vila-create`, {}, true);
    const captured = await json<{ item: Participation }>(
      `/api/operator/cases/${id}/demo-capture`,
      {},
      true
    );
    assert.equal(captured.item.area, 'Tecnologia');
    assert.deepEqual(captured.item.subjects, ['Tecnologia', 'Recomeços']);
    assert.ok(captured.item.profileCollectedAt);
    await json(`/api/operator/cases/${id}/source`, sample.pt, true);
    assert.equal((await request(`/api/operator/cases/${id}/publish`, {}, true)).status, 400);
    const review = await json<{ reviewUrl: string }>(
      `/api/operator/cases/${id}/review-link`,
      {},
      true
    );
    const reviewToken = new URL(review.reviewUrl).searchParams.get('r')!;
    assert.equal(
      (await request(`/api/review/${reviewToken}`, { decision: 'approve', revision: 99 })).status,
      400
    );
    await json(`/api/review/${reviewToken}`, {
      decision: 'changes',
      revision: 1,
      comment: 'Conferir este ponto no ensaio.',
    });
    await json(`/api/review/${reviewToken}`, { decision: 'approve', revision: 1 });
    for (const locale of ['en', 'fr'] as const)
      await json(
        `/api/operator/cases/${id}/translation`,
        { ...sample[locale], locale, reviewed: true },
        true
      );
    await json(
      `/api/operator/cases/${id}/permissions`,
      {
        publicNameAllowed: true,
        profileAllowed: false,
        contactAllowed: false,
        contact: '',
        evidence: 'Autorização fictícia exclusivamente para ensaio.',
      },
      true
    );
    await json(`/api/operator/cases/${id}/publish`, {}, true);
    const published = await json<{ status: string }>(`/api/stories/${publicId}`);
    assert.equal(published.status, 'published');
    const catalog = await json<{ articles: Record<string, unknown>[] }>('/api/catalog');
    assert.equal(catalog.articles.length, 1);
    assert.equal(catalog.articles[0]!.profileAllowed, false);
    for (const secret of [
      'tokenHash',
      'receiptHash',
      'vilaCaseId',
      'paymentReference',
      'ENSAIO-SEM-TRANSFERENCIA',
      'restrictions',
    ])
      assert.equal(JSON.stringify(catalog).includes(secret), false);
    const hashes: string[] = [];
    for (const locale of ['pt', 'en', 'fr'] as const) {
      const response = await request(`/api/stories/${publicId}/pdf?lang=${locale}`);
      assert.equal(response.status, 200);
      const bytes = await response.arrayBuffer();
      const pdf = await PDFDocument.load(bytes);
      assert.equal(pdf.getTitle(), sample[locale].title);
      assert.ok(pdf.getPageCount() > 0);
      hashes.push(String(bytes.byteLength));
    }
    assert.ok(new Set(hashes).size > 1);
    const edition = await request('/api/edition/pdf?lang=fr');
    assert.equal(edition.status, 200);
    assert.ok((await PDFDocument.load(await edition.arrayBuffer())).getPageCount() >= 2);
    const manyStories = await PDFDocument.load(
      await editionPdf(
        directory,
        Array.from({ length: 22 }, () => store.get(id)),
        'pt',
        true
      )
    );
    assert.ok(
      manyStories.getPageCount() >= 24,
      'A long table of contents must continue on another page.'
    );
    assert.equal(
      (
        await request(
          `/api/operator/cases/${id}/close`,
          {
            mode: 'deleted',
            independentBackup: true,
            cutoffNotified: true,
            evidence: 'Ensaio de fechamento sem arquivo.',
          },
          true
        )
      ).status,
      400
    );
    await json(`/api/operator/cases/${id}/archive`, { editionCompleted: true }, true);
    await json(
      `/api/operator/cases/${id}/close`,
      {
        mode: 'archived',
        independentBackup: true,
        cutoffNotified: true,
        evidence: 'Grupo fictício. Ensaio de arquivo e cópia independente.',
      },
      true
    );
    assert.equal((await json<{ status: string }>(`/api/stories/${publicId}`)).status, 'published');
    const events = store.events(id);
    assert.ok(events.some((event) => event.kind === 'archive-verified'));
    assert.ok(events.some((event) => event.kind === 'group-closure-recorded'));
    const backup = JSON.parse(
      await readFile(path.join(directory, 'restore-check', id, 'manifest.json'), 'utf8')
    ) as Record<string, string>;
    assert.ok(Object.keys(backup).some((file) => file.startsWith('f02/')));
    const another = store.create({ name: 'Ensaio de revisão', locale: 'pt' });
    store.mutate(another.item.id, 'test', 'setup', (item) => {
      item.received = true;
      item.profileCollectedAt = new Date().toISOString();
      item.paidAt = new Date().toISOString();
      item.state = 'paid';
    });
    store.saveSource(another.item.id, sample.pt);
    const old = store.reviewLink(another.item.id);
    store.approve(old, 1, 'approve', '');
    store.translate(another.item.id, 'en', sample.en, true);
    store.saveSource(another.item.id, { ...sample.pt, title: 'Fonte alterada' });
    assert.equal(store.get(another.item.id).approval, null);
    assert.deepEqual(store.get(another.item.id).translations, {});
    assert.throws(() => store.fromReview(old));
    const rotated = store.rotateInvitation(id);
    assert.throws(() => store.fromToken(raw));
    assert.equal(store.fromToken(rotated).id, id);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('three refusals end the invitation without confirming participation', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-prices-'));
  const { Store } = await import('../server/store');
  const store = new Store(directory);
  try {
    const created = store.create({ name: 'Ensaio de recusa', locale: 'fr' });
    let view = store.invitation(created.inviteToken);
    for (const action of ['open', 'offer', 'decline', 'decline'])
      view = store.inviteAction(created.inviteToken, action, view.revision);
    assert.equal(view.amount, 47);
    view = store.inviteAction(created.inviteToken, 'decline', view.revision);
    assert.equal(view.state, 'declined');
    assert.equal(store.get(created.item.id).paidAt, null);
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});
