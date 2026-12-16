import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, mkdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { get } from 'node:http';
import { createSite } from '../server/main';
import { invitationImageKey } from '../server/link-preview';

test('social previews include the recipient and a real PNG without opening the invitation or leaking private material', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'ozqara-social-'));
  const outDir = path.join(directory, 'out');
  await mkdir(path.join(outDir, 'convite'), { recursive: true });
  const fixture =
    '<!doctype html><html><head><title>Fixture</title></head><body><noscript id="public-reading"></noscript></body></html>';
  await writeFile(path.join(outDir, 'index.html'), fixture);
  await writeFile(path.join(outDir, 'convite', 'index.html'), fixture);
  const site = createSite({
    dataDir: path.join(directory, 'state'),
    outDir,
    mode: 'live',
    publicOnly: true,
    publicOrigin: 'https://ozqara.com',
  });
  await new Promise<void>((resolve) => site.server.listen(0, '127.0.0.1', resolve));
  const local = `http://127.0.0.1:${(site.server.address() as { port: number }).port}`;
  try {
    const { item, inviteToken } = site.store.create({
      name: 'Ana & "Luz" <Silva>',
      locale: 'pt',
      phone: '+351900000009',
      reason: 'Carta privada que nao deve aparecer na previa.',
    });
    const before = site.store.get(item.id);
    const events = site.store.events(item.id);
    const response = await fetch(`${local}/convite/?c=${inviteToken}&name=PessoaNaoAutorizada`, {
      headers: { 'User-Agent': 'WhatsApp/2.22.19.78 I', 'X-Forwarded-Host': 'hostile.example' },
    });
    assert.equal(response.status, 200);
    const html = await response.text();
    const head = html.split('</head>')[0]!;
    assert.match(
      head,
      /property="og:title" content="Ana &amp; &quot;Luz&quot; &lt;Silva&gt;, este convite é para você\."/
    );
    assert.match(head, /property="og:locale" content="pt_PT"/);
    assert.match(head, /property="og:image:width" content="1200"/);
    assert.ok(html.indexOf('property="og:title"') < 300000);
    assert.doesNotMatch(
      html,
      /351900000009|Carta privada|PessoaNaoAutorizada|hostile\.example|€147/
    );
    const imageUrl = new URL(head.match(/property="og:image" content="([^"]+)"/)![1]!);
    assert.equal(imageUrl.origin, 'https://ozqara.com');
    assert.equal(imageUrl.href.includes(inviteToken), false);
    const images = await Promise.all([
      fetch(local + imageUrl.pathname),
      fetch(local + imageUrl.pathname),
    ]);
    const png = Buffer.from(await images[0]!.arrayBuffer());
    assert.equal(images[0]!.status, 200);
    assert.equal(images[0]!.headers.get('content-type'), 'image/png');
    assert.equal(images[0]!.headers.get('x-robots-tag'), 'noindex, nofollow');
    assert.ok(png.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])));
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    assert.ok(png.length < 600000);
    assert.deepEqual(Buffer.from(await images[1]!.arrayBuffer()), png);
    const imageHead = await fetch(local + imageUrl.pathname, { method: 'HEAD' });
    assert.equal(imageHead.status, 200);
    assert.equal(Number(imageHead.headers.get('content-length')), png.length);
    assert.equal((await imageHead.arrayBuffer()).byteLength, 0);
    assert.deepEqual(site.store.get(item.id), before);
    assert.deepEqual(site.store.events(item.id), events);
    const next = { ...before, state: 'accepted' as const, offerIndex: 1, revision: 99 };
    assert.equal(invitationImageKey(next), invitationImageKey(before));
    const previewHtml = await (await fetch(`${local}/convite/?c=${inviteToken}&preview=1`)).text();
    assert.match(
      previewHtml,
      /og:url" content="https:\/\/ozqara.com\/convite\/\?c=[^"&]+&amp;preview=1/
    );
    const invalid = await (await fetch(`${local}/convite/?c=invalid-token`)).text();
    assert.doesNotMatch(invalid, /Ana|Luz|Silva/);
    const french = await (await fetch(`${local}/?lang=fr`)).text();
    assert.match(french, /og:locale" content="fr_FR/);
    const generic = await fetch(`${local}/social/ozqara-fr.png`);
    assert.equal(generic.status, 200);
    assert.ok((await generic.arrayBuffer()).byteLength < 600000);
    const robots = await (await fetch(local + '/robots.txt')).text();
    assert.match(robots, /User-agent: WhatsApp/);
    assert.match(robots, /Allow: \/social\//);
    assert.match(robots, /User-agent: \*\nDisallow: \/api\/\nDisallow: \/convite\//);
    site.store.mutate(item.id, 'operator', 'test-name-update', (row) => {
      row.name = 'Ana Silva';
      return { test: true };
    });
    assert.equal((await fetch(local + imageUrl.pathname)).status, 404);
    assert.equal(
      (await fetch(local + '/social/convite/not-a-case/' + '0'.repeat(64) + '.png')).status,
      404
    );
  } finally {
    await new Promise<void>((resolve) => site.server.close(() => resolve()));
    site.store.db.close();
    await rm(directory, { recursive: true, force: true });
  }
});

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
