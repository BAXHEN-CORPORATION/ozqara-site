import { PDFDocument, rgb, type PDFFont, type PDFPage } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import QRCode from 'qrcode';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { type Locale, type Participation, type TextVersion, locales } from '../src/domain/model';
import { hash } from './store';

const wine = rgb(111 / 255, 38 / 255, 61 / 255),
  ink = rgb(35 / 255, 35 / 255, 33 / 255),
  paper = rgb(247 / 255, 244 / 255, 238 / 255);
const labels = {
  pt: { edition: 'EDIÇÃO DIGITAL', demo: 'DEMONSTRAÇÃO · PERSONAGEM FICTÍCIA' },
  en: { edition: 'DIGITAL EDITION', demo: 'DEMONSTRATION · FICTIONAL PERSON' },
  fr: { edition: 'ÉDITION NUMÉRIQUE', demo: 'DÉMONSTRATION · PERSONNAGE FICTIF' },
};
const clean = (text: string) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of clean(text).split(/\s+/)) {
    if (font.widthOfTextAtSize(word, size) > width) {
      if (current) {
        lines.push(current);
        current = '';
      }
      let fragment = '';
      for (const character of word) {
        if (font.widthOfTextAtSize(fragment + character, size) > width) {
          lines.push(fragment);
          fragment = '';
        }
        fragment += character;
      }
      current = fragment;
    } else if (font.widthOfTextAtSize(`${current} ${word}`.trim(), size) > width) {
      lines.push(current);
      current = word;
    } else current = `${current} ${word}`.trim();
  }
  if (current) lines.push(current);
  return lines;
}
async function documentBase(locale: Locale) {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setLanguage(locale);
  doc.setAuthor('OZQARA');
  doc.setCreator('OZQARA · edição digital');
  const serif = await doc.embedFont(await readFile('public/fonts/SourceSerif4-Regular.ttf'), {
    subset: true,
  });
  const sans = await doc.embedFont(await readFile('public/fonts/SourceSans3-Regular.ttf'), {
    subset: true,
  });
  return { doc, serif, sans };
}
export async function articlePdf(
  text: TextVersion,
  locale: Locale,
  name: string,
  demo: boolean,
  photo?: { bytes: Uint8Array; credit: string }
): Promise<Uint8Array> {
  const { doc, serif, sans } = await documentBase(locale);
  doc.setTitle(text.title);
  let page!: PDFPage;
  let y = 0;
  const fresh = () => {
    page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: paper });
    page.drawText('OZQARA', { x: 48, y: 791, font: serif, size: 19, color: wine });
    page.drawText(`${labels[locale].edition} / ${locale.toUpperCase()}`, {
      x: 380,
      y: 794,
      font: sans,
      size: 9,
      color: ink,
    });
    page.drawLine({
      start: { x: 48, y: 775 },
      end: { x: 547, y: 775 },
      color: wine,
      thickness: 0.7,
    });
    y = 735;
  };
  const draw = (value: string, font: PDFFont, size: number, leading: number, color = ink) => {
    for (const line of wrap(value, font, size, 499)) {
      if (y < 70) fresh();
      page.drawText(line, { x: 48, y, font, size, color });
      y -= leading;
    }
  };
  fresh();
  if (demo) {
    draw(labels[locale].demo, sans, 9, 15, wine);
    y -= 12;
  }
  draw(text.title, serif, 30, 38, wine);
  y -= 15;
  draw(name, sans, 11, 17);
  y -= 22;
  draw(text.summary, serif, 15, 23);
  y -= 24;
  if (photo) {
    const image = await doc.embedJpg(photo.bytes);
    const ratio = Math.min(499 / image.width, 235 / image.height);
    const width = image.width * ratio;
    const height = image.height * ratio;
    if (y - height < 100) fresh();
    page.drawImage(image, { x: 48, y: y - height, width, height });
    y -= height + 17;
    draw(`Photo: ${photo.credit}`, sans, 8, 13);
    y -= 18;
  }
  for (const paragraph of text.body.split(/\n+/)) {
    draw(paragraph, sans, 11.5, 19);
    y -= 13;
  }
  if (text.caption) {
    y -= 10;
    draw(text.caption, sans, 9, 15);
  }
  for (const [index, sheet] of doc.getPages().entries())
    sheet.drawText(
      `OZQARA · ${locale.toUpperCase()}                                     ${index + 1} / ${doc.getPageCount()}`,
      { x: 48, y: 35, font: sans, size: 9, color: ink }
    );
  return doc.save();
}
export async function generatePdfs(root: string, item: Participation, demo: boolean) {
  const folder = path.join(root, 'published', item.publicId!);
  await mkdir(folder, { recursive: true });
  const manifest: Record<
    string,
    { sha256: string; bytes: number; sourceRevision: number; file: string }
  > = {};
  for (const locale of locales) {
    const version = item.translations[locale];
    if (!version?.reviewed) throw new Error('Há traduções por revisar.');
    let photo: { bytes: Uint8Array; credit: string } | undefined;
    if (item.photo) {
      if (!/^[a-f0-9]{32}\.jpg$/.test(item.photo.file)) throw new Error('Foto inválida.');
      const photoBytes = await readFile(path.join(root, 'vila', 'site-photos', item.photo.file));
      if (hash(photoBytes) !== item.photo.sha256) throw new Error('Integridade da foto inválida.');
      photo = { bytes: photoBytes, credit: item.photo.credit };
    }
    const bytes = await articlePdf(version, locale, item.name, demo, photo);
    const filename = `${locale}-${version.sourceRevision}-${version.revision}.pdf`;
    await writeFile(path.join(folder, filename), bytes);
    manifest[locale] = {
      sha256: hash(Buffer.from(bytes)),
      bytes: bytes.length,
      sourceRevision: version.sourceRevision,
      file: filename,
    };
  }
  await writeFile(
    path.join(folder, 'manifest.json'),
    JSON.stringify(
      {
        fingerprint: hash(JSON.stringify(item.translations)),
        photoHash: item.photo?.sha256 ?? null,
        files: manifest,
      },
      null,
      2
    )
  );
  return manifest;
}
export async function presenceCard(item: Participation, baseUrl: string): Promise<Uint8Array> {
  const { doc, serif, sans } = await documentBase(item.locale);
  doc.setTitle('OZQARA · cartão de presença');
  const page = doc.addPage([595, 360]);
  page.drawRectangle({ x: 0, y: 0, width: 595, height: 360, color: paper });
  page.drawRectangle({ x: 0, y: 300, width: 595, height: 60, color: wine });
  page.drawText('OZQARA', { x: 30, y: 320, font: serif, size: 24, color: paper });
  const title = {
    pt: 'Uma voz que persiste.',
    en: 'A voice that endures.',
    fr: 'Une voix qui demeure.',
  }[item.locale];
  page.drawText(title, { x: 30, y: 253, font: serif, size: 25, color: wine });
  let y = 208;
  for (const line of wrap(item.name, serif, 20, 350)) {
    page.drawText(line, { x: 30, y, font: serif, size: 20, color: ink });
    y -= 28;
  }
  const subtitle = {
    pt: 'Presença confirmada na edição digital.',
    en: 'Confirmed participation in the digital edition.',
    fr: 'Participation confirmée à l’édition numérique.',
  }[item.locale];
  for (const line of wrap(subtitle, sans, 12, 330)) {
    page.drawText(line, { x: 30, y: y - 10, font: sans, size: 12, color: ink });
    y -= 18;
  }
  const link = `${baseUrl}/edicoes/edicao-01/${item.publicId}/`;
  const png = await doc.embedPng(
    await QRCode.toBuffer(link, { width: 200, margin: 1, errorCorrectionLevel: 'M' })
  );
  page.drawImage(png, { x: 425, y: 150, width: 135, height: 135 });
  page.drawText('PT / EN / FR', { x: 445, y: 133, font: sans, size: 10, color: wine });
  page.drawText('Força que encontra voz.', { x: 30, y: 42, font: serif, size: 14, color: wine });
  return doc.save();
}
export async function editionPdf(
  root: string,
  items: Participation[],
  locale: Locale,
  demo: boolean
): Promise<Uint8Array> {
  const { doc, serif, sans } = await documentBase(locale);
  doc.setTitle(`OZQARA · 01 · ${locale.toUpperCase()}`);
  const entries: { original: PDFDocument; lines: string[] }[] = [];
  for (const item of items) {
    const folder = path.join(root, 'published', item.publicId!);
    const manifest = JSON.parse(await readFile(path.join(folder, 'manifest.json'), 'utf8')) as {
      fingerprint: string;
      files: Record<string, { file: string; sha256: string }>;
    };
    const file = manifest.files[locale];
    if (
      !file ||
      !/^(pt|en|fr)-\d+-\d+\.pdf$/.test(file.file) ||
      manifest.fingerprint !== hash(JSON.stringify(item.translations))
    )
      throw new Error('A edição precisa atualizar seus PDFs.');
    const bytes = await readFile(path.join(folder, file.file));
    if (hash(bytes) !== file.sha256)
      throw new Error('A integridade do PDF precisa de conferência.');
    entries.push({
      original: await PDFDocument.load(bytes),
      lines: wrap(item.translations[locale]!.title, serif, 15, 450),
    });
  }
  const groups: (typeof entries)[] = [[]];
  let remaining = 450;
  for (const entry of entries) {
    const height = entry.lines.length * 25 + 14;
    if (remaining < height) {
      groups.push([]);
      remaining = 610;
    }
    groups.at(-1)!.push(entry);
    remaining -= height;
  }
  let pageOffset = groups.length + 1;
  for (const [index, group] of groups.entries()) {
    const page = doc.addPage([595.28, 841.89]);
    page.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: paper });
    page.drawText('OZQARA', {
      x: 48,
      y: 754,
      font: serif,
      size: index === 0 ? 48 : 25,
      color: wine,
    });
    if (index === 0) {
      page.drawText(
        { pt: 'Além do que se vê.', en: 'Beyond what we see.', fr: 'Au-delà des apparences.' }[
          locale
        ],
        { x: 48, y: 680, font: serif, size: 29, color: wine }
      );
      page.drawText(`01 / ${labels[locale].edition} / ${locale.toUpperCase()}`, {
        x: 48,
        y: 635,
        font: sans,
        size: 10,
        color: ink,
      });
      if (demo)
        page.drawText(labels[locale].demo, { x: 48, y: 595, font: sans, size: 9, color: wine });
    }
    let y = index === 0 ? 520 : 680;
    for (const entry of group) {
      page.drawText(String(pageOffset).padStart(2, '0'), {
        x: 48,
        y,
        font: sans,
        size: 11,
        color: wine,
      });
      for (const line of entry.lines) {
        page.drawText(line, { x: 90, y, font: serif, size: 15, color: ink });
        y -= 25;
      }
      y -= 14;
      pageOffset += entry.original.getPageCount();
    }
  }
  for (const entry of entries) {
    const pages = await doc.copyPages(entry.original, entry.original.getPageIndices());
    for (const page of pages) doc.addPage(page);
  }
  return doc.save();
}
