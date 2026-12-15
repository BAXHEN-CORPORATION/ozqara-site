import { locales, resolveLocale, type Locale } from '@/domain/model';

export const languagePreferenceKey = 'ozqara-language';

export function preferredSiteLocale(
  requested: string | null,
  preferences: readonly string[],
  saved?: string | null
): Locale {
  if (requested !== null) return resolveLocale([requested.trim()]);
  if (saved && locales.includes(saved as Locale)) return saved as Locale;
  return resolveLocale(preferences);
}

export function languageUrl(href: string, locale: Locale): string {
  const url = new URL(href, 'https://ozqara.invalid');
  url.searchParams.set('lang', locale);
  return `${url.pathname}${url.search}${url.hash}`;
}
