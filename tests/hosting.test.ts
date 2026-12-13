import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { get } from 'node:http';
import { createSite } from '../server/main';

test('public hosting keeps operator access private and generates canonical invitation links', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-hosting-'));
  const options = { dataDir: directory, publicOrigin: 'https://ozqara.com', mode: 'live' as const };
  const publicSite = createSite({
    ...options,
    publicOnly: true,
    allowedOrigins: ['https://ozqara.netlify.app'],
  });
  const privateSite = createSite(options);
  await Promise.all(
    [publicSite, privateSite].map(
      (site) => new Promise<void>((resolve) => site.server.listen(0, '127.0.0.1', resolve))
    )
  );
  const address = (site: typeof publicSite) =>
    `http://127.0.0.1:${(site.server.address() as { port: number }).port}`;
  const publicAddress = address(publicSite);
  const privateAddress = address(privateSite);
  try {
    for (const route of [
      '/operacao/',
      '/operacao/index.html',
      '/%6fperacao/',
      '/validacao/',
      '/api/operator/bootstrap',
      '/api/operator/cases',
    ]) {
      const response = await fetch(publicAddress + route);
      assert.equal(response.status, 404, route);
      assert.equal(response.headers.get('set-cookie'), null);
      await response.text();
    }
    const config = await fetch(publicAddress + '/api/config');
    assert.equal((await config.json()).demo, false);
    const catalog = await fetch(publicAddress + '/api/catalog');
    assert.deepEqual(await catalog.json(), { articles: [] });
    const hostileHost = await new Promise<number>((resolve, reject) => {
      get(publicAddress + '/api/config', { headers: { Host: 'untrusted.example' } }, (response) => {
        response.resume();
        response.on('end', () => resolve(response.statusCode!));
      }).on('error', reject);
    });
    assert.equal(hostileHost, 403);
    const home = await fetch(publicAddress + '/');
    assert.equal(home.status, 200);
    assert.equal(home.headers.get('x-robots-tag'), null);
    assert.match(home.headers.get('content-security-policy') ?? '', /nonce-/);
    await home.text();
    const robots = await fetch(publicAddress + '/robots.txt');
    assert.match(await robots.text(), /Disallow: \/operacao\//);

    const bootstrap = await fetch(privateAddress + '/api/operator/bootstrap');
    const csrf = (await bootstrap.json()).csrf;
    const cookie = bootstrap.headers.get('set-cookie')!.split(';')[0]!;
    const created = await fetch(privateAddress + '/api/operator/cases', {
      method: 'POST',
      headers: {
        Origin: privateAddress,
        'Content-Type': 'application/json',
        Cookie: cookie,
        'X-Ozqara-Csrf': csrf,
      },
      body: JSON.stringify({ name: 'Pessoa de teste de hospedagem', locale: 'pt' }),
    });
    assert.equal(created.status, 201);
    const result = await created.json();
    assert.ok(result.inviteUrl.startsWith('https://ozqara.com/convite/?c='));
    const raw = new URL(result.inviteUrl).searchParams.get('c');
    const invitationAddress = `${publicAddress}/api/invitations/${raw}`;
    const invitation = await (await fetch(invitationAddress)).json();
    const act = (origin: string, revision: number, action: string) =>
      fetch(invitationAddress + '/action', {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, revision }),
      });
    const hostileOrigin = await act('https://untrusted.example', invitation.revision, 'open');
    assert.equal(hostileOrigin.status, 403);
    await hostileOrigin.text();
    const opened = await act('https://ozqara.com', invitation.revision, 'open');
    assert.equal(opened.status, 200);
    const openedData = await opened.json();
    const offer = await act('https://ozqara.netlify.app', openedData.revision, 'offer');
    assert.equal(offer.status, 200);
    await offer.text();
  } finally {
    for (const site of [publicSite, privateSite]) {
      await new Promise<void>((resolve) => site.server.close(() => resolve()));
      site.store.db.close();
    }
    await rm(directory, { recursive: true, force: true });
  }
});

test('production refuses demonstration data and invalid public origins', async () => {
  for (const publicOrigin of [
    'http://ozqara.com',
    'https://ozqara.com/path',
    'https://user:secret@ozqara.com',
  ]) {
    assert.throws(() => createSite({ publicOrigin }), /HTTPS/);
  }
  assert.throws(() => createSite({ publicOnly: true }), /OZQARA_PUBLIC_ORIGIN/);
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-mode-'));
  const site = createSite({ dataDir: directory });
  try {
    site.store.create({ name: 'Demonstração de teste', locale: 'pt' });
    assert.throws(() => createSite({ dataDir: directory, mode: 'live' }), /banco vazio/);
    assert.equal(site.store.settings().demo, true);
  } finally {
    site.store.db.close();
    await rm(directory, { recursive: true, force: true });
  }
});
