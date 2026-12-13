import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm, rename } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { batchCsv, parseBatch, duplicateNames, type BatchResult } from '../src/domain/batch';
import { participantProfileSchema, publicationBlockers } from '../src/domain/model';
import { Store } from '../server/store';
import { createSite } from '../server/main';
import { sample } from './fixtures';

test('batch preview accepts lists, Excel and quoted CSV, validates every row and flags homonyms', () => {
  assert.deepEqual(
    parseBatch('Ana Silva\nCosta, Bruno', 'pt').map((row) => row.name),
    ['Ana Silva', 'Costa, Bruno']
  );
  assert.equal(parseBatch('João "Joca" Silva', 'pt')[0]!.name, 'João "Joca" Silva');
  assert.equal(parseBatch('idioma,nome,mensagem\nfr,Marie,Bonjour', 'pt')[0]!.name, 'Marie');
  const rows = parseBatch(
    '\uFEFFnome;idioma;mensagem\r\n"Ana; Silva";fr;"Uma mensagem\ncom duas linhas"\r\nBruno;;',
    'en',
    'Padrão'
  );
  assert.deepEqual(rows[0], {
    name: 'Ana; Silva',
    locale: 'fr',
    reason: 'Uma mensagem\ncom duas linhas',
  });
  assert.equal(rows[1]!.locale, 'en');
  assert.equal(rows[1]!.reason, 'Padrão');
  assert.equal(
    parseBatch('nome,idioma,mensagem\n"Costa, Ana",pt,"Olá, Ana"', 'en')[0]!.name,
    'Costa, Ana'
  );
  assert.equal(parseBatch('nome\tidioma\tmensagem\nMarie\tfr\tBienvenue', 'pt')[0]!.locale, 'fr');
  assert.equal(parseBatch('Ana\tpt\tUma mensagem', 'en')[0]!.reason, 'Uma mensagem');
  assert.throws(() => parseBatch('nome;idioma\nAna;de', 'pt'), /Linha 2/);
  assert.throws(() => parseBatch('nome;email\nAna;email', 'pt'), /Cabeçalho/);
  assert.throws(() => parseBatch('nome;idioma\n"Ana;pt', 'pt'), /aspas/);
  assert.throws(() => parseBatch('nome;idioma\nAna;pt;extra', 'pt'), /colunas extras/);
  assert.throws(
    () => parseBatch(Array.from({ length: 1001 }, (_, i) => `Pessoa ${i}`).join('\n'), 'pt'),
    /1000/
  );
  assert.equal(duplicateNames(parseBatch('Ána Silva\nana   silva', 'pt')).length, 1);
  const contacts = parseBatch(
    '\uFEFF"nome";"telefone"\r\n"Ana Teste";"+351900000001"\r\n"Bruno Teste";"00258840000001"',
    'pt'
  );
  assert.equal(contacts[0]!.phone, '+351900000001');
  assert.equal(contacts[1]!.phone, '+258840000001');
  assert.equal(contacts[0]!.reason, '');
  assert.throws(() => parseBatch('nome;telefone\nAna;928431812', 'pt'), /Linha 2/);
  assert.throws(() => parseBatch('nome;telefone\nAna;+351invalid', 'pt'), /Linha 2/);
  assert.throws(() => parseBatch('nome;telefone\n;+351900000001', 'pt'), /Linha 2/);
});

test('a contact file larger than 200 preserves each phone with its link and keeps phones private', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-contacts-'));
  const store = new Store(directory);
  try {
    const source =
      'nome;telefone\n' +
      Array.from(
        { length: 308 },
        (_, i) => `Pessoa ficticia ${i};+3519${String(i).padStart(8, '0')}`
      ).join('\n');
    const rows = parseBatch(source, 'pt');
    const batch = store.createBatch({ requestKey: randomUUID(), rows }, 'http://127.0.0.1:3100');
    assert.equal(batch.count, 308);
    for (let i = 0; i < rows.length; i++) {
      const row = batch.rows[i]!;
      assert.equal(row.phone, rows[i]!.phone);
      const raw = new URL(row.inviteUrl).searchParams.get('c')!;
      assert.equal(store.fromToken(raw).phone, row.phone);
      assert.equal(JSON.stringify(store.invitation(raw)).includes(row.phone!), false);
      assert.equal(
        JSON.stringify(store.publicProjection(store.get(row.id))).includes(row.phone!),
        false
      );
    }
    const csv = batchCsv(batch);
    assert.ok(csv.includes('"nome";"telefone";"idioma";"link";"estado"'));
    assert.ok(csv.includes(rows[0]!.phone!));
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('batch creation is atomic, retryable, encrypted and recoverable; replaced links are marked', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-batch-'));
  let store = new Store(directory);
  try {
    const request = { requestKey: randomUUID(), rows: parseBatch('Ana Silva\nBruno Costa', 'pt') };
    const result = store.createBatch(request, 'http://127.0.0.1:3100');
    assert.equal(result.count, 2);
    assert.notEqual(result.rows[0]!.inviteUrl, result.rows[1]!.inviteUrl);
    for (const row of result.rows) {
      const token = new URL(row.inviteUrl).searchParams.get('c')!;
      assert.equal(store.fromToken(token).name, row.name);
      assert.equal(store.fromToken(token).profileCollectedAt, null);
      assert.equal(
        String(
          store.db.prepare('SELECT result FROM batches WHERE id=?').get(result.id)!.result
        ).includes(token),
        false
      );
      assert.equal(JSON.stringify(store.events(row.id)).includes(token), false);
    }
    assert.deepEqual(store.createBatch(request, 'http://127.0.0.1:3100'), result);
    assert.equal(store.list().length, 2);
    assert.throws(
      () => store.createBatch({ ...request, rows: parseBatch('Other person', 'en') }, ''),
      /outra lista/
    );
    assert.throws(() =>
      store.createBatch({ requestKey: randomUUID(), rows: [{ name: 'X', locale: 'pt' }] }, '')
    );
    const repeats = { requestKey: randomUUID(), rows: parseBatch('Ana Silva\nana silva', 'pt') };
    assert.throws(() => store.createBatch(repeats, ''), /repetidos/);
    assert.equal(store.list().length, 2);
    store.db.exec(
      `CREATE TRIGGER batch_failure BEFORE INSERT ON cases WHEN json_extract(NEW.data,'$.name')='Fail Here' BEGIN SELECT RAISE(ABORT,'simulated failure'); END;`
    );
    assert.throws(
      () =>
        store.createBatch(
          { requestKey: randomUUID(), rows: parseBatch('First Person\nFail Here', 'pt') },
          ''
        ),
      /simulated failure/
    );
    assert.equal(store.list().length, 2);
    assert.equal(store.batches().length, 1);
    assert.equal(
      store.db.prepare("SELECT count(*) AS n FROM events WHERE kind='invitation-created'").get()!.n,
      2
    );
    store.db.exec('DROP TRIGGER batch_failure');
    store.close();
    store = new Store(directory);
    assert.deepEqual(store.batch(result.id, 'http://127.0.0.1:3100'), result);
    store.rotateInvitation(result.rows[0]!.id);
    assert.equal(store.batch(result.id, '').rows[0]!.active, false);
    const allowed = store.createBatch({ ...repeats, allowDuplicates: true }, '');
    assert.equal(allowed.count, 2);
    assert.notEqual(allowed.rows[0]!.id, allowed.rows[1]!.id);
    const filename = path.join(directory, 'batch-key.bin');
    await rename(filename, filename + '.backup');
    assert.throws(() => store.batch(result.id, ''), /Chave dos lotes ausente/);
    await rename(filename + '.backup', filename);
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('CSV preserves names and quotes, and prevents spreadsheet formula execution', () => {
  const batch: BatchResult = {
    id: 'test',
    createdAt: '',
    count: 2,
    rows: [
      {
        id: '1',
        name: '=2+2',
        locale: 'pt',
        inviteUrl: 'http://127.0.0.1/convite/?c=abc',
        active: true,
      },
      {
        id: '2',
        name: 'Ana "Silva"; Jr',
        locale: 'fr',
        inviteUrl: 'http://127.0.0.1/convite/?c=def',
        active: false,
      },
    ],
  };
  const csv = batchCsv(batch);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(csv.includes('"\'=2+2"'));
  assert.ok(csv.includes('"Ana ""Silva""; Jr"'));
  assert.ok(csv.includes('"substituido"'));
});

test('participant profile must come from intake before source writing, and changes invalidate editorial approval', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-profile-'));
  const store = new Store(directory);
  try {
    const created = store.create({
      name: 'Profile test',
      locale: 'pt',
      area: 'Operator guessed',
      subjects: ['Guess'],
    });
    const id = created.item.id;
    assert.equal(created.item.area, '');
    assert.deepEqual(created.item.subjects, []);
    store.mutate(id, 'test', 'setup', (item) => {
      item.paidAt = '2026-12-13';
      item.received = true;
    });
    assert.throws(() => store.saveSource(id, sample.pt), /respondidos pelo participante/);
    assert.throws(
      () => store.receiveProfile(id, {}, { sha256: 'test', exportId: 'test' }),
      /coleta deve incluir/
    );
    const answers = {
      area: { text: 'Design' },
      topics: { text: 'Arte, ARTE; Identidade\nMemória' },
    };
    const receipt = {
      sha256: 'test',
      exportId: 'test',
      case: { privateNote: 'private raw export' },
    };
    store.receiveProfile(id, answers, receipt);
    assert.equal(JSON.stringify(store.events(id)).includes('private raw export'), false);
    assert.deepEqual(store.get(id).subjects, ['ARTE', 'Identidade', 'Memória']);
    store.saveSource(id, sample.pt);
    const review = store.reviewLink(id);
    store.approve(review, 1, 'approve', '');
    store.translate(id, 'en', sample.en, true);
    store.receiveProfile(id, answers, { sha256: 'test', exportId: 'another-export' });
    assert.ok(store.get(id).approval); // Reimport of the same answers preserves approval.
    store.receiveProfile(
      id,
      { ...answers, topics: { text: 'Arquitetura' } },
      { sha256: 'changed', exportId: 'changed' }
    );
    assert.equal(store.get(id).approval, null);
    assert.deepEqual(store.get(id).translations, {});
    assert.throws(() => store.fromReview(review));
    const legacy = { ...created.item };
    delete legacy.profileCollectedAt;
    assert.equal(
      publicationBlockers(legacy).some((message) => message.includes('Área de atuação')),
      false
    );
    assert.equal(participantProfileSchema.safeParse({ area: 'X', topics: 'Art' }).success, false);
    assert.equal(
      participantProfileSchema.safeParse({ area: 'Design', topics: 'X' }).success,
      false
    );
  } finally {
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});

test('batch API and CSV require operator session; a repeated POST returns the existing links', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-batch-api-'));
  const { server, store } = createSite({ dataDir: directory });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  try {
    assert.equal((await fetch(base + '/api/operator/batches')).status, 401);
    const boot = await fetch(base + '/api/operator/bootstrap');
    const { csrf } = (await boot.json()) as { csrf: string };
    const cookie = boot.headers.get('set-cookie')!.split(';')[0]!;
    const data = { requestKey: randomUUID(), rows: parseBatch('Ana Silva\nMarie Test', 'fr') };
    const headers = {
      Cookie: cookie,
      Origin: base,
      'X-Ozqara-Csrf': csrf,
      'Content-Type': 'application/json',
    };
    const create = () =>
      fetch(base + '/api/operator/batches', {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
    const a = await create();
    assert.equal(a.status, 201);
    const batch = (await a.json()) as BatchResult;
    assert.deepEqual(await (await create()).json(), batch);
    assert.equal(store.list().length, 2);
    assert.equal((await fetch(`${base}/api/operator/batches/${batch.id}/csv`)).status, 401);
    const csv = await fetch(`${base}/api/operator/batches/${batch.id}/csv`, { headers });
    assert.equal(csv.status, 200);
    assert.match(csv.headers.get('content-type')!, /text\/csv/);
    assert.ok((await csv.text()).includes('Marie Test'));
    const unauthenticated = await fetch(base + '/api/operator/batches', {
      method: 'POST',
      headers: { Cookie: cookie, Origin: base, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    assert.equal(unauthenticated.status, 401);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    store.close();
    await rm(directory, { recursive: true, force: true });
  }
});
