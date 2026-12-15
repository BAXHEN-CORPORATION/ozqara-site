import { z } from 'zod';
import { createSchema, type Locale } from './model';
import type { OutreachMessage } from './outreach';

export const MAX_BATCH_SIZE = 1000;
export const batchSchema = z.object({
  requestKey: z.string().uuid(),
  rows: z.array(createSchema).min(1).max(MAX_BATCH_SIZE),
  allowDuplicates: z.boolean().default(false),
});
export type BatchRow = z.infer<typeof createSchema>;
export interface BatchSummary {
  id: string;
  createdAt: string;
  count: number;
}
export interface BatchResult extends BatchSummary {
  rows: {
    id: string;
    name: string;
    phone?: string;
    locale: Locale;
    inviteUrl: string;
    active: boolean;
    outreach?: OutreachMessage | undefined;
  }[];
}
const normalized = (name: string) =>
  name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
export function duplicateNames(rows: BatchRow[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const row of rows) {
    const key = normalized(row.name);
    if (seen.has(key)) duplicates.add(row.name);
    seen.add(key);
  }
  return [...duplicates];
}
const aliases: Record<string, string> = {
  nome: 'name',
  name: 'name',
  nom: 'name',
  telefone: 'phone',
  phone: 'phone',
  telephone: 'phone',
  numero: 'phone',
  número: 'phone',
  idioma: 'locale',
  language: 'locale',
  langue: 'locale',
  locale: 'locale',
  mensagem: 'reason',
  message: 'reason',
  reason: 'reason',
  instagram: 'ig_profileUrl',
  fonte_instagram: 'ig_sourceUrl',
  identidade_confirmada: 'ig_identityConfirmed',
  observacao_instagram: 'ig_observation',
  detalhe_instagram: 'ig_detail',
  gancho_curiosidade: 'ig_curiosity',
  projeto: 'ig_project',
  finalidade: 'ig_purpose',
  frase: 'ig_quote',
  conquista: 'ig_milestone',
  conhecimento: 'ig_expertise',
  iniciativa: 'ig_initiative',
  acao: 'ig_action',
  pauta: 'ig_headline',
  recomeco: 'ig_restart',
  variacao: 'variant',
};
function csvRecords(input: string, separator: string): { cells: string[]; line: number }[] {
  const records: { cells: string[]; line: number }[] = [];
  let cells: string[] = [],
    cell = '',
    quoted = false,
    closed = false,
    line = 1,
    start = 1;
  const endCell = () => {
    cells.push(cell);
    cell = '';
    closed = false;
  };
  const endRow = () => {
    endCell();
    if (cells.some((v) => v.trim())) records.push({ cells, line: start });
    cells = [];
    start = line + 1;
  };
  for (let i = 0; i < input.length; i++) {
    const char = input[i]!;
    if (quoted) {
      if (char === '"') {
        if (input[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        cell += char;
        if (char === '\n') line++;
      }
    } else if (char === '"') {
      if (cell || closed) throw new Error(`Linha ${line}: aspas devem envolver a célula inteira.`);
      quoted = true;
    } else if (char === separator) endCell();
    else if (char === '\n') {
      endRow();
      line++;
    } else if (closed && char.trim())
      throw new Error(`Linha ${line}: conteúdo após as aspas finais.`);
    else if (!closed) cell += char;
  }
  if (quoted) throw new Error(`Linha ${start}: aspas não fechadas.`);
  if (cell || cells.length || closed) endRow();
  return records;
}
export function parseBatch(input: string, locale: Locale, reason = ''): BatchRow[] {
  if (input.length > 300000)
    throw new Error(`Lista muito grande. Use até ${MAX_BATCH_SIZE} participantes por lote.`);
  const source = input
    .replace(/^\uFEFF/, '')
    .replace(/\r\n?/g, '\n')
    .trim();
  if (!source) return [];
  const first = source.split('\n')[0]!;
  // Commas in an ordinary name remain part of that name. CSV needs a header.
  const separator = first.includes('\t')
    ? '\t'
    : first.includes(';')
      ? ';'
      : /^"?(nome|name|nom|telefone|phone|telephone|numero|número|idioma|locale|language|langue|mensagem|message|reason)"?\s*,/i.test(
            first
          )
        ? ','
        : '\0';
  const records =
    separator === '\0'
      ? source
          .split('\n')
          .map((name, i) => ({ cells: [name], line: i + 1 }))
          .filter((row) => row.cells[0]!.trim())
      : csvRecords(source, separator);
  const header = records[0]!.cells.map((v) => aliases[v.trim().toLowerCase()]);
  const hasHeader = header.includes('name');
  if (hasHeader && (header.some((v) => !v) || new Set(header).size !== header.length))
    throw new Error(
      'Cabeçalho inválido. Use nome, telefone, idioma, mensagem e os campos de Instagram documentados, sem colunas repetidas.'
    );
  const columns = hasHeader ? header : ['name', 'locale', 'reason'];
  const data = hasHeader ? records.slice(1) : records;
  if (!data.length || data.length > MAX_BATCH_SIZE)
    throw new Error(`Informe entre 1 e ${MAX_BATCH_SIZE} participantes por lote.`);
  return data.map(({ cells, line }) => {
    if (cells.length > columns.length) throw new Error(`Linha ${line}: há colunas extras.`);
    const record = Object.fromEntries(cells.map((v, i) => [columns[i]!, v.trim()]));
    const instagram = Object.fromEntries(
      Object.entries(record)
        .filter(([key, val]) => key.startsWith('ig_') && val)
        .map(([key, val]) => [
          key.slice(3),
          key === 'ig_identityConfirmed' ? /^(sim|true|1)$/i.test(val) : val,
        ])
    );
    const result = createSchema.safeParse({
      name: record.name,
      locale: record.locale || locale,
      reason: record.reason || reason,
      ...(record.phone === undefined ? {} : { phone: record.phone }),
      ...(Object.keys(instagram).length || record.variant
        ? { outreach: { variant: record.variant || 'auto', instagram } }
        : {}),
    });
    if (!result.success)
      throw new Error(
        `Linha ${line}: ${result.error.issues.map((issue) => issue.message).join(' ')} Confira nome, telefone internacional, idioma e dados do Instagram.`
      );
    return result.data;
  });
}
export function batchCsv(batch: BatchResult): string {
  const cell = (value: string) =>
    '"' + (/^[\s]*[=+@-]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"';
  return (
    '\uFEFF' +
    [
      [
        'nome',
        'telefone',
        'idioma',
        'link',
        'estado',
        'variacao',
        'mensagem_whatsapp',
        'envio_confirmado',
        'abertura_unica',
      ],
      ...batch.rows.map((row) => [
        row.name,
        row.phone ?? '',
        row.locale,
        row.inviteUrl,
        row.active ? 'ativo' : 'substituido',
        row.outreach?.variant ?? '',
        row.outreach?.message ?? '',
        row.outreach?.sentAt ?? '',
        row.outreach?.clickedAt ?? '',
      ]),
    ]
      .map((row) => row.map(cell).join(';'))
      .join('\r\n') +
    '\r\n'
  );
}
