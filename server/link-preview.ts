import { spawn } from 'node:child_process';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import type { Locale, Participation } from '../src/domain/model';
import { publicCopy } from '../src/lib/public-copy';
import { tessaCopy } from '../src/lib/tessa-copy';
import { preferredSiteLocale, languageUrl } from '../src/lib/site-language';
import { Store, hash } from './store';

const design = 'ozqara-preview-v1';
const invitationCopy = {
  pt: {
    title: (name: string) => `${name}, este convite é para você.`,
    description: 'Uma carta preparada especialmente para você. Abra o envelope e descubra.',
    eyebrow: 'UMA CARTA PARA VOCÊ',
    open: 'ABRA O SEU CONVITE',
  },
  en: {
    title: (name: string) => `${name}, this invitation is for you.`,
    description: 'A letter prepared especially for you. Open the envelope and discover it.',
    eyebrow: 'A LETTER FOR YOU',
    open: 'OPEN YOUR INVITATION',
  },
  fr: {
    title: (name: string) => `${name}, cette invitation est pour vous.`,
    description: 'Une lettre préparée spécialement pour vous. Ouvrez l’enveloppe et découvrez-la.',
    eyebrow: 'UNE LETTRE POUR VOUS',
    open: 'OUVREZ VOTRE INVITATION',
  },
};
const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!
  );
export const invitationImageKey = (item: Pick<Participation, 'tokenHash' | 'name' | 'locale'>) =>
  hash(`${design}|${item.tokenHash}|${item.name}|${item.locale}`);

function artwork(locale: Locale, name?: string) {
  const c = publicCopy[locale];
  return {
    kind: name ? 'invitation' : 'magazine',
    name: name ?? '',
    signature: c.common.signature,
    eyebrow: invitationCopy[locale].eyebrow,
    footer: name ? invitationCopy[locale].open : c.home.free,
    coverTitle: [c.home.beyond, c.home.beyondEm],
  };
}

export function linkPreview(
  store: Store,
  url: URL,
  origin: string,
  acceptLanguage: string
): string {
  let locale = preferredSiteLocale(
    url.searchParams.get('lang'),
    acceptLanguage.split(',').map((part) => part.split(';')[0]?.trim() ?? '')
  );
  let title = `OZQARA — ${publicCopy[locale].common.signature}`;
  let description = publicCopy[locale].home.description;
  let canonical = new URL(languageUrl(url.pathname + url.search, locale), origin).href;
  let image = `${origin}/social/ozqara-${locale}.png`;
  let alt = title;
  if (/^\/tessa-valcour\/?$/.test(url.pathname)) {
    title = `Tessa Valcour · ${publicCopy[locale].shell.virtualAssistant} · OZQARA`;
    description = tessaCopy[locale].lead;
    image = `${origin}/characters/tessa-valcour/social-v001.png`;
    alt = tessaCopy[locale].portraitAlt;
  } else if (/^\/convite\/?$/.test(url.pathname)) {
    const raw = url.searchParams.get('c');
    try {
      const item = store.fromToken(raw ?? '');
      locale = item.locale;
      title = invitationCopy[locale].title(item.name);
      description = invitationCopy[locale].description;
      const invitation = new URL('/convite/', origin);
      invitation.searchParams.set('c', raw!);
      if (url.searchParams.get('preview') === '1') invitation.searchParams.set('preview', '1');
      canonical = invitation.href;
      image = `${origin}/social/convite/${item.id}/${invitationImageKey(item)}.png`;
      alt = title;
    } catch {
      canonical = `${origin}/convite/`;
    }
  } else {
    const parts = url.pathname.split('/').filter(Boolean);
    if ((parts[0] === 'edicoes' && parts.length === 3) || parts[0] === 'materia') {
      const id = url.searchParams.get('id') ?? parts.at(-1);
      const article = store.published().find((row) => row.id === id);
      const version = article?.versions[locale] ?? article?.versions.en;
      if (article && version) {
        title = version.title;
        description = `${article.name} · ${version.summary}`;
        alt = `OZQARA — ${publicCopy[locale].common.signature}`;
      }
    }
  }
  const tags: Record<string, string> = {
    'og:type': 'website',
    'og:site_name': 'OZQARA',
    'og:title': title,
    'og:description': description,
    'og:url': canonical,
    'og:locale': { pt: 'pt_PT', en: 'en_GB', fr: 'fr_FR' }[locale],
    'og:image': image,
    'og:image:type': 'image/png',
    'og:image:width': '1200',
    'og:image:height': '630',
    'og:image:alt': alt,
  };
  if (image.startsWith('https:')) tags['og:image:secure_url'] = image;
  return (
    Object.entries(tags)
      .map(([property, content]) => `<meta property="${property}" content="${escape(content)}"/>`)
      .join('') +
    `<meta name="twitter:card" content="summary_large_image"/><meta name="twitter:title" content="${escape(title)}"/><meta name="twitter:description" content="${escape(description)}"/><meta name="twitter:image" content="${escape(image)}"/>`
  );
}

export function previewImage(
  store: Store,
  pathname: string
): { key: string; data: ReturnType<typeof artwork>; personal: boolean } | null {
  const generic = pathname.match(/^\/social\/ozqara-(pt|en|fr)\.png$/);
  if (generic) {
    const locale = generic[1] as Locale;
    return { key: hash(`${design}|site|${locale}`), data: artwork(locale), personal: false };
  }
  const personal = pathname.match(
    /^\/social\/convite\/([a-zA-Z0-9_-]{10,80})\/([a-f0-9]{64})\.png$/
  );
  if (!personal) return null;
  try {
    const item = store.get(personal[1]!);
    if (invitationImageKey(item) !== personal[2]) return null;
    return { key: personal[2]!, data: artwork(item.locale, item.name), personal: true };
  } catch {
    return null;
  }
}

const pending = new Map<string, Promise<Buffer>>();
let active = 0;
const waiting: Array<() => void> = [];
async function draw(data: ReturnType<typeof artwork>): Promise<Buffer> {
  if (active >= 2) await new Promise<void>((resolve) => waiting.push(resolve));
  else active++;
  try {
    return await new Promise<Buffer>((resolve, reject) => {
      const child = spawn(
        process.env.OZQARA_PYTHON || 'python',
        ['-X', 'utf8', path.resolve('server/preview_image.py')],
        { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true }
      );
      const chunks: Buffer[] = [];
      let size = 0;
      const timer = setTimeout(() => {
        child.kill();
        reject(new Error('A imagem do convite não respondeu a tempo.'));
      }, 15000);
      child.stdout.on('data', (chunk: Buffer) => {
        size += chunk.length;
        if (size > 600000) child.kill();
        else chunks.push(chunk);
      });
      child.stderr.resume();
      child.on('error', () => {
        clearTimeout(timer);
        reject(new Error('A imagem do convite está indisponível.'));
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        const bytes = Buffer.concat(chunks);
        if (
          code !== 0 ||
          size > 600000 ||
          !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        )
          reject(new Error('Não foi possível preparar a imagem do convite.'));
        else resolve(bytes);
      });
      child.stdin.on('error', () => {});
      child.stdin.end(JSON.stringify(data));
    });
  } finally {
    const next = waiting.shift();
    if (next) next();
    else active--;
  }
}

export async function renderPreview(
  root: string,
  image: NonNullable<ReturnType<typeof previewImage>>
): Promise<Buffer> {
  const filename = path.join(root, 'link-previews', `${image.key}.png`);
  try {
    return await readFile(filename);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
  }
  const existing = pending.get(filename);
  if (existing) return existing;
  if (pending.size >= 32) throw new Error('A prévia está sendo preparada. Tente novamente.');
  const task = (async () => {
    const bytes = await draw(image.data);
    await mkdir(path.dirname(filename), { recursive: true, mode: 0o700 });
    const temporary = `${filename}.${randomBytes(8).toString('hex')}.tmp`;
    try {
      await writeFile(temporary, bytes, { mode: 0o600 });
      await rename(temporary, filename);
    } finally {
      await rm(temporary, { force: true });
    }
    return bytes;
  })();
  pending.set(filename, task);
  try {
    return await task;
  } finally {
    pending.delete(filename);
  }
}
