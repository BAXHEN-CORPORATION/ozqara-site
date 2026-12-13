import { z } from 'zod';
import { outreachInputSchema, type OutreachProfile } from './outreach';

export const locales = ['pt', 'en', 'fr'] as const;
export type Locale = (typeof locales)[number];
export const localeSchema = z.enum(locales);
export const localeNames: Record<Locale, string> = {
  pt: 'Português',
  en: 'English',
  fr: 'Français',
};
export function resolveLocale(
  preferences: readonly string[],
  available: readonly Locale[] = locales
): Locale {
  for (const language of preferences) {
    const base = language.toLowerCase().split('-')[0];
    if (locales.includes(base as Locale) && available.includes(base as Locale))
      return base as Locale;
  }
  return 'en';
}
export type InvitationState =
  'sealed' | 'opened' | 'introduced' | 'offered' | 'accepted' | 'declined' | 'paid';
export interface TextVersion {
  title: string;
  summary: string;
  body: string;
  caption: string;
  revision: number;
}
export interface Translation extends TextVersion {
  sourceRevision: number;
  reviewed: boolean;
  reviewer: string | null;
}
export interface Approval {
  revision: number;
  actor: string;
  at: string;
  language: Locale;
}
export interface EditorialPhoto {
  materialId: string;
  file: string;
  sha256: string;
  credit: string;
}
export interface Participation {
  id: string;
  tokenHash: string;
  name: string;
  locale: Locale;
  reason: string;
  phone?: string;
  outreach?: OutreachProfile | undefined;
  state: InvitationState;
  offerIndex: number;
  acceptedAmount: number | null;
  revision: number;
  coverInterest: boolean;
  paidAt: string | null;
  paymentReference: string | null;
  publicId: string | null;
  telegramUrl: string | null;
  vilaCaseId: string | null;
  received: boolean;
  receiptHash: string | null;
  publicNameAllowed: boolean;
  profileAllowed: boolean;
  contactAllowed: boolean;
  contact: string;
  area: string;
  subjects: string[];
  profileCollectedAt?: string | null;
  source: TextVersion | null;
  approval: Approval | null;
  reviewHash: string | null;
  photo: EditorialPhoto | null;
  translations: Partial<Record<Locale, Translation>>;
  publishedAt: string | null;
  archiveAt: string | null;
  closedAt: string | null;
  closeMode: string | null;
  createdAt: string;
  updatedAt: string;
}
export const amounts = [147, 97, 47] as const;
export function currentAmount(item: Participation): number {
  return amounts[item.offerIndex] ?? 147;
}
export const textSchema = z.object({
  title: z.string().trim().min(3).max(160),
  summary: z.string().trim().min(20).max(1200),
  body: z.string().trim().min(60).max(60000),
  caption: z.string().trim().max(1000).default(''),
});
export const createSchema = z.object({
  name: z.string().trim().min(2).max(120),
  locale: localeSchema,
  reason: z.string().trim().max(800).default(''),
  outreach: outreachInputSchema.optional(),
  phone: z
    .string()
    .trim()
    .max(40)
    .transform((value) => {
      const digits = value.replace(/[()\s.-]/g, '');
      return digits.startsWith('00') ? '+' + digits.slice(2) : digits;
    })
    .pipe(
      z
        .string()
        .regex(/^(?:\+[1-9]\d{7,14})?$/, 'Use um telefone internacional com + e código do país.')
    )
    .optional(),
});
export const MAX_INVITATION_LETTER_LENGTH = 6000;
export const invitationLetterSchema = z.string().trim().min(5).max(MAX_INVITATION_LETTER_LENGTH);
export const participantProfileSchema = z.object({
  area: z.string().trim().min(2).max(100),
  topics: z
    .string()
    .trim()
    .min(2)
    .max(800)
    .transform((value) => [
      ...new Map(
        value
          .split(/[,;\n]+/)
          .map((text) => text.trim())
          .filter(Boolean)
          .map((text) => [text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase(), text])
      ).values(),
    ])
    .pipe(z.array(z.string().min(2).max(60)).min(1).max(12)),
});
export function publicationBlockers(item: Participation): string[] {
  const errors: string[] = [];
  if (!item.paidAt) errors.push('Pagamento não confirmado.');
  if (!item.received) errors.push('Entrega editorial ainda não recebida da Vila.');
  if (item.profileCollectedAt === null)
    errors.push('Área de atuação e assuntos ainda não respondidos pelo participante.');
  if (!item.source || item.approval?.revision !== item.source.revision)
    errors.push('A versão atual da matéria não foi aprovada pelo participante.');
  for (const locale of locales) {
    const version = item.translations[locale];
    if (!version || version.sourceRevision !== item.source?.revision || !version.reviewed)
      errors.push(`Versão ${locale.toUpperCase()} pendente ou desatualizada.`);
  }
  if (!item.publicNameAllowed)
    errors.push('Autorização para identificar a pessoa na matéria não registrada.');
  return errors;
}
export interface PublicArticle {
  id: string;
  title: string;
  name: string;
  area: string;
  subjects: string[];
  versions: Partial<Record<Locale, TextVersion>>;
  publishedAt: string;
  profileAllowed: boolean;
  contact: string | null;
  demo: boolean;
  photoCredit: string | null;
}
export interface InvitationView {
  name: string;
  locale: Locale;
  reason: string;
  state: InvitationState;
  amount: number;
  revision: number;
  coverInterest: boolean;
  publicId: string | null;
  telegramUrl: string | null;
}
export interface ReviewView {
  name: string;
  locale: Locale;
  source: TextVersion;
  approved: boolean;
  photoCredit: string | null;
}
export interface PublicConfig {
  demo: boolean;
  whatsappConfigured: boolean;
  editionTitle: string;
}
