import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, rename } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  instagramSchema,
  outreachInputSchema,
  variantIds,
  variants,
  renderOutreach,
} from '../src/domain/outreach';
import { parseBatch, batchCsv } from '../src/domain/batch';
import { Store } from '../server/store';
import { createSite } from '../server/main';

const evidence = instagramSchema.parse({
  profileUrl: 'https://www.instagram.com/exemplo_ficticio/',
  sourceUrl: 'https://www.instagram.com/p/exemplo_ficticio/',
  identityConfirmed: true,
  observation: 'você criou um projeto de confeitaria',
  detail: 'as receitas de família',
  project: 'Marca Fictícia',
  purpose: 'compartilhar receitas',
  quote: 'Cada receita tem uma história',
  milestone: 'a abertura de um espaço',
  expertise: 'confeitaria',
  initiative: 'Oficinas Fictícias',
  action: 'ensina receitas',
  headline: 'Como uma receita de família deu origem a uma marca',
  restart: 'a mudança de profissão',
});

test('ten messages require verified evidence, preserve the closing and use the preferred language', () => {
  const texts = variantIds
    .filter((id) => !variants.find((entry) => entry.id === id)!.manualOnly)
    .map((id) => renderOutreach('Pessoa Fictícia', 'pt', id, evidence));
  assert.equal(new Set(texts).size, 10);
  for (const text of texts) {
    assert.ok(text.includes('Sou a Tessa Valcour.'));
    assert.ok(text.includes(evidence.observation));
    assert.ok(text.endsWith('Por isso, criei esse convite especialmente para você:'));
    assert.ok(!text.includes('[link') && !text.includes('undefined'));
  }
  for (const id of variantIds) {
    assert.match(renderOutreach('Example', 'en', id, evidence), /especially for you:$/);
    assert.match(renderOutreach('Exemple', 'fr', id, evidence), /spécialement pour vous :$/);
  }
  for (const profileUrl of [
    'https://instagram.com.evil.example/a',
    'http://instagram.com/a',
    'https://user@instagram.com/a',
  ])
    assert.equal(instagramSchema.safeParse({ ...evidence, profileUrl }).success, false);
  assert.equal(instagramSchema.safeParse({ ...evidence, identityConfirmed: false }).success, false);
  assert.equal(
    outreachInputSchema.safeParse({ variant: 'V03', instagram: { ...evidence, quote: '' } })
      .success,
    false
  );
});

test('the personal project invitation introduces Tessa after the story and is available by manual choice', () => {
  const text = renderOutreach('Zilvone', 'pt', 'V11', {
    ...evidence,
    observation: 'você fundou o Projeto Vozes Livres',
    project: 'Projeto Vozes Livres',
  });
  assert.equal(
    text,
    'Oi, Zilvone! Vi no seu Instagram que você fundou o Projeto Vozes Livres.\n\nGostaria de apresentar aos leitores da nossa revista a pessoa incrível por trás desse projeto: como tudo começou e o caminho que você percorreu até aqui.\n\nEu sou a Tessa Valcour, da OZQARA, e criei esse convite especialmente para você:'
  );
  assert.equal(
    outreachInputSchema.safeParse({ variant: 'V11', instagram: { ...evidence, project: '' } })
      .success,
    false
  );
});

test('the specific editorial invitation requires a sourced detail and topic and stays out of automatic distribution', async () => {
  for (const field of ['detail', 'headline'] as const)
    assert.equal(
      outreachInputSchema.safeParse({
        variant: 'V12',
        instagram: { ...evidence, [field]: '' },
      }).success,
      false
    );
  assert.equal(variants.find((entry) => entry.id === 'V12')!.manualOnly, true);
  const parsed = outreachInputSchema.parse({
    variant: 'V12',
    instagram: {
      ...evidence,
      detail: 'Na publicação de aniversário, você contou como iniciou a confeitaria.',
      headline: 'as escolhas por trás da marca',
    },
  });
  const text = renderOutreach('Pessoa Fictícia', 'pt', 'V12', parsed.instagram);
  assert.ok(text.startsWith(`Oi, Pessoa Fictícia! ${parsed.instagram.detail}`));
  assert.ok(text.includes(`uma matéria com você sobre ${parsed.instagram.headline},`));
  assert.ok(text.indexOf('Eu sou a Tessa Valcour') > text.indexOf('uma matéria'));
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-specific-'));
  const store = new Store(directory);
  try {
    const { item } = store.create({ name: 'Pessoa Fictícia', locale: 'pt' });
    const message = store.outreach.prepare(item.id, parsed, 'https://ozqara.com');
    assert.equal(message.variant, 'V12');
    assert.equal(message.body, text);
    assert.equal(message.sentAt, null);
    assert.equal(store.outreach.get(item.id, 'https://ozqara.com')!.inviteUrl, message.inviteUrl);
    store.outreach.markSent(item.id, message.id, 'https://ozqara.com');
    assert.throws(() => store.outreach.prepare(item.id, parsed, 'https://ozqara.com'), /enviada/);
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('curiosity continues after contact confirmation without repeating the introduction and preserves tracking', async () => {
  assert.equal(variants.find((entry) => entry.id === 'V13')!.manualOnly, true);
  for (const field of ['detail', 'curiosity'] as const)
    assert.equal(
      outreachInputSchema.safeParse({
        variant: 'V13',
        instagram: {
          ...evidence,
          curiosity: 'Esse detalhe me deu uma ideia para você.',
          [field]: '',
        },
      }).success,
      false
    );
  for (const locale of ['pt', 'en', 'fr'] as const) {
    const text = renderOutreach('Example', locale, 'V13', {
      ...evidence,
      detail: 'Um detalhe profissional verificado.',
      curiosity: 'Uma ligação pessoal com o convite.',
    });
    assert.ok(text.startsWith('Um detalhe profissional verificado.'));
    assert.doesNotMatch(text, /Tessa|Bonjour|Hi,|Oi,|matéria|revista|magazine|revue/);
  }
  const rows = parseBatch(
    `nome;telefone;instagram;fonte_instagram;identidade_confirmada;observacao_instagram;variacao;detalhe_instagram;gancho_curiosidade\nContato Fictício;+351900000009;${evidence.profileUrl};${evidence.sourceUrl};sim;você criou uma escola de desenho;V13;Na sua publicação, você apresentou um projeto da escola.;Esse encontro entre criar e ensinar me deu uma ideia para você.`,
    'pt'
  );
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-curiosity-'));
  const store = new Store(directory);
  try {
    const { item, inviteToken } = store.create(rows[0]);
    const message = store.outreach.prepare(
      item.id,
      rows[0]!.outreach,
      'https://ozqara.com',
      inviteToken
    );
    assert.equal(message.variant, 'V13');
    assert.equal(new URL(message.inviteUrl).searchParams.get('c'), inviteToken);
    assert.equal(store.get(item.id).state, 'sealed');
    const original = store.get(item.id);
    store.outreach.markSent(item.id, message.id, 'https://ozqara.com');
    store.outreach.visit(inviteToken);
    store.outreach.visit(inviteToken);
    const metric = store.outreach.metrics().find((entry) => entry.variant === 'V13')!;
    assert.equal(metric.sent, 1);
    assert.equal(metric.clicked, 1);
    assert.equal(metric.ctr, 1);
    assert.deepEqual(store.get(item.id), original);
    assert.throws(
      () => store.outreach.prepare(item.id, rows[0]!.outreach, 'https://ozqara.com'),
      /enviada/
    );
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('attribution is persistent, unique, frozen after sending and independent of editorial revisions', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-outreach-'));
  let store = new Store(directory);
  try {
    const { item, inviteToken } = store.create({ name: 'Pessoa de Teste', locale: 'pt' });
    let message = store.outreach.prepare(
      item.id,
      { variant: 'V03', instagram: evidence },
      'https://ozqara.com'
    );
    const raw = new URL(message.inviteUrl).searchParams.get('c')!;
    assert.equal(store.fromToken(raw).id, item.id);
    assert.equal(store.fromToken(inviteToken).id, item.id);
    assert.equal(store.invitation(raw).revision, item.revision);
    assert.equal(JSON.stringify(store.invitation(raw)).includes(evidence.profileUrl), false);
    assert.equal(JSON.stringify(store.events(item.id)).includes(raw), false);
    assert.equal(
      JSON.stringify(store.db.prepare('SELECT * FROM outreach_messages').all()).includes(raw),
      false
    );
    store.outreach.visit(raw);
    assert.equal(store.outreach.metrics()[2]!.sent, 0);
    assert.equal(store.outreach.metrics()[2]!.clicked, 0);
    assert.equal(store.outreach.metrics()[2]!.ctr, null);
    assert.throws(
      () => store.outreach.markSent(item.id, 'stale-id', 'https://ozqara.com'),
      /substituída/
    );
    message = store.outreach.markSent(item.id, message.id, 'https://ozqara.com');
    store.outreach.markSent(item.id, message.id, 'https://ozqara.com');
    store.outreach.visit(raw);
    store.outreach.visit(raw);
    store.outreach.progress(raw);
    assert.equal(store.get(item.id).revision, item.revision);
    assert.deepEqual(store.outreach.metrics()[2], {
      variant: 'V03',
      name: 'Frase da própria pessoa',
      prepared: 1,
      sent: 1,
      clicked: 1,
      progressed: 1,
      accepted: 0,
      paid: 0,
      ctr: 1,
    });
    assert.equal(store.outreach.metrics('fr')[2]!.sent, 0);
    assert.throws(
      () => store.outreach.prepare(item.id, { variant: 'V01', instagram: evidence }, ''),
      /já foi enviada/
    );
    store.db.close();
    store = new Store(directory);
    assert.equal(store.outreach.get(item.id, 'https://ozqara.com')!.inviteUrl, message.inviteUrl);
    assert.equal(store.outreach.metrics()[2]!.clicked, 1);
    store.rotateInvitation(item.id);
    assert.equal(store.outreach.get(item.id, 'https://ozqara.com')!.active, false);
    assert.throws(() => store.fromToken(raw), /não encontrado/);
    assert.equal(store.outreach.metrics()[2]!.sent, 1);
    await rename(path.join(directory, 'batch-key.bin'), path.join(directory, 'saved-key.bin'));
    assert.throws(() => store.outreach.get(item.id, ''), /Chave dos lotes ausente/);
  } finally {
    store.db.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('automatic distribution balances eligible variants and batch import carries messages into CSV', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-outreach-batch-'));
  const store = new Store(directory);
  try {
    const simple = {
      profileUrl: evidence.profileUrl,
      sourceUrl: evidence.sourceUrl,
      identityConfirmed: true,
      observation: evidence.observation,
    };
    for (let i = 0; i < 20; i++)
      store.create({
        name: `Contato fictício ${i}`,
        locale: 'pt',
        outreach: { instagram: simple },
      });
    const metrics = store.outreach.metrics();
    assert.equal(metrics[7]!.prepared, 10);
    assert.equal(metrics[9]!.prepared, 10);
    assert.equal(
      metrics.reduce((total, row) => total + row.prepared, 0),
      20
    );
    const rows = parseBatch(
      `nome;telefone;instagram;fonte_instagram;identidade_confirmada;observacao_instagram;variacao;frase\nContato CSV;+351900000001;${evidence.profileUrl};${evidence.sourceUrl};sim;você criou um projeto;V03;Cada receita tem uma história`,
      'pt'
    );
    const batch = store.createBatch({ requestKey: randomUUID(), rows }, 'https://ozqara.com');
    assert.equal(batch.rows[0]!.outreach!.variant, 'V03');
    assert.ok(batchCsv(batch).includes('Por isso, criei esse convite especialmente para você:'));
    const count = store.list().length;
    assert.throws(
      () =>
        store.createBatch(
          {
            requestKey: randomUUID(),
            rows: [
              { name: 'Novo contato', locale: 'pt' },
              {
                name: 'Perfil errado',
                locale: 'pt',
                outreach: { instagram: { ...simple, identityConfirmed: false } },
              },
            ],
          },
          ''
        ),
      /true/
    );
    assert.equal(store.list().length, count);
    assert.throws(
      () => parseBatch(`nome;instagram\nSem fonte;${evidence.profileUrl}`, 'pt'),
      /Linha 2/
    );
  } finally {
    store.db.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('an existing invitation can be personalized without changing its address', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-existing-invite-'));
  const store = new Store(directory);
  try {
    const { item, inviteToken } = store.create({ name: 'Pessoa de Exemplo', locale: 'pt' });
    assert.throws(
      () =>
        store.outreach.prepare(
          item.id,
          { variant: 'V07', instagram: evidence },
          'https://ozqara.com',
          'invalid-token'
        ),
      /não é o convite atual/
    );
    const draft = store.outreach.prepare(
      item.id,
      { variant: 'V07', instagram: evidence },
      'https://ozqara.com',
      inviteToken
    );
    assert.equal(draft.inviteUrl, `https://ozqara.com/convite/?c=${inviteToken}`);
    const edited = store.outreach.prepare(
      item.id,
      { variant: 'V11', instagram: evidence },
      'https://ozqara.com'
    );
    assert.equal(edited.inviteUrl, draft.inviteUrl);
    store.outreach.markSent(item.id, edited.id, 'https://ozqara.com');
    store.outreach.visit(inviteToken);
    assert.equal(store.outreach.metrics()[10]!.clicked, 1);
    assert.equal(store.get(item.id).state, 'sealed');
  } finally {
    store.db.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('HTTP tracking ignores GET previews and crawlers, protects metrics and records real browser visits once', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-outreach-http-'));
  const site = createSite({ dataDir: directory });
  await new Promise<void>((resolve) => site.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(site.server.address() as { port: number }).port}`;
  try {
    const created = site.store.create({ name: 'Pessoa HTTP', locale: 'pt' });
    const message = site.store.outreach.prepare(
      created.item.id,
      { variant: 'V01', instagram: evidence },
      base
    );
    site.store.outreach.markSent(created.item.id, message.id, base);
    const raw = new URL(message.inviteUrl).searchParams.get('c')!;
    const endpoint = `${base}/api/invitations/${raw}`;
    const original = await (await fetch(endpoint)).json();
    const crawler = await fetch(`${base}/convite/?c=${raw}`, {
      headers: { 'User-Agent': 'WhatsApp/2.22.20.72 A' },
    });
    assert.match(
      await crawler.text(),
      /og:title" content="Pessoa HTTP, este convite é para você\./
    );
    assert.deepEqual(await (await fetch(endpoint)).json(), original);
    const previewAction = await fetch(endpoint + '/action', {
      method: 'POST',
      headers: { Origin: base, 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'open', revision: original.revision, preview: true }),
    });
    assert.equal(previewAction.status, 400);
    await previewAction.json();
    assert.deepEqual(await (await fetch(endpoint)).json(), original);
    const visit = async (data: unknown, agent = 'Browser Example') => {
      const response = await fetch(endpoint + '/visit', {
        method: 'POST',
        headers: { Origin: base, 'Content-Type': 'application/json', 'User-Agent': agent },
        body: JSON.stringify(data),
      });
      assert.equal(response.status, 200);
      await response.json();
    };
    await visit({ visible: true, preview: true });
    await visit({ visible: true }, 'WhatsApp LinkPreview');
    await visit({ visible: false });
    assert.equal(site.store.outreach.metrics()[0]!.clicked, 0);
    const unauthenticated = await fetch(base + '/api/operator/outreach-metrics');
    assert.equal(unauthenticated.status, 401);
    await unauthenticated.text();
    await visit({ visible: true });
    await visit({ visible: true });
    assert.equal(site.store.outreach.metrics()[0]!.clicked, 1);
    const bootstrap = await fetch(base + '/api/operator/bootstrap');
    const { csrf } = await bootstrap.json();
    const cookie = bootstrap.headers.get('set-cookie')!.split(';')[0]!;
    const savedMessage = site.store.outreach.get(created.item.id, base)!;
    const longLetter =
      'Uma carta pessoal desenvolve fatos profissionais verificados e explica o convite.\n\n'
        .repeat(22)
        .trim();
    assert.ok(longLetter.length > 800);
    const edit = (reason: string) =>
      fetch(`${base}/api/operator/cases/${created.item.id}/invitation-copy`, {
        method: 'POST',
        headers: {
          Origin: base,
          'Content-Type': 'application/json',
          Cookie: cookie,
          'X-Ozqara-Csrf': csrf,
        },
        body: JSON.stringify({ reason }),
      });
    const edited = await edit(longLetter);
    assert.equal(edited.status, 200);
    assert.equal((await edited.json()).item.reason, longLetter);
    assert.equal(site.store.invitation(raw).reason, longLetter);
    assert.equal(site.store.invitation(raw).state, 'sealed');
    assert.deepEqual(site.store.outreach.get(created.item.id, base), savedMessage);
    const oversized = await edit('x'.repeat(6001));
    assert.equal(oversized.status, 400);
    await oversized.json();
    assert.equal(site.store.invitation(raw).reason, longLetter);
    const response = await fetch(base + '/api/operator/outreach-metrics?locale=pt', {
      headers: { Cookie: cookie },
    });
    assert.equal(response.status, 200);
    const result = await response.json();
    assert.equal(result.metrics[0].ctr, 1);
    assert.equal(JSON.stringify(result).includes(evidence.profileUrl), false);
  } finally {
    await new Promise<void>((resolve) => site.server.close(() => resolve()));
    site.store.db.close();
    await rm(directory, { recursive: true, force: true });
  }
});
