'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Locale } from '@/domain/model';
import { languagePreferenceKey, languageUrl, preferredSiteLocale } from '@/lib/site-language';

const LanguageContext = createContext<{
  locale: Locale;
  change: (locale: Locale) => void;
} | null>(null);

export function SiteLanguage({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    const readPreference = () => {
      if (/^\/(operacao|validacao)(\/|$)/.test(location.pathname)) {
        document.documentElement.lang = 'pt';
      }
      let saved: string | null = null;
      try {
        saved = localStorage.getItem(languagePreferenceKey);
      } catch {}
      setLocale(
        preferredSiteLocale(
          new URL(location.href).searchParams.get('lang'),
          navigator.languages?.length ? navigator.languages : [navigator.language],
          saved
        )
      );
    };
    readPreference();
    window.addEventListener('popstate', readPreference);
    return () => window.removeEventListener('popstate', readPreference);
  }, []);
  const change = (language: Locale) => {
    setLocale(language);
    try {
      localStorage.setItem(languagePreferenceKey, language);
    } catch {}
    history.replaceState({}, '', languageUrl(location.href, language));
  };
  return <LanguageContext.Provider value={{ locale, change }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('SiteLanguage provider is required.');
  return { ...context, href: (path: string) => languageUrl(path, context.locale) };
}
