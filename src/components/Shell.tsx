'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X, ArrowRight, Globe2 } from 'lucide-react';
import { type PublicConfig, type Locale, locales, localeNames } from '@/domain/model';
import { useResource } from '@/lib/api';
import { publicCopy } from '@/lib/public-copy';
import { languageUrl } from '@/lib/site-language';
import { useLanguage } from './SiteLanguage';
import styles from './shell.module.css';

export function Mark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 96 96" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeWidth="7">
        <path d="M75 44A31 31 0 1 0 44 75" />
        <path d="m54 54 30 30" />
      </g>
    </svg>
  );
}
export function Brand({ locale = 'pt' }: { locale?: Locale }) {
  return (
    <a
      className={styles.brand}
      href={languageUrl('/', locale)}
      aria-label={publicCopy[locale].common.brandHome}
    >
      <Mark />
      <span>OZQARA</span>
    </a>
  );
}
export function Shell({
  children,
  quiet = false,
  locale: fixedLocale,
  title,
  description,
}: {
  children: React.ReactNode;
  quiet?: boolean;
  locale?: Locale;
  title?: string;
  description?: string;
}) {
  const [open, setOpen] = useState(false);
  const { data } = useResource<PublicConfig>('/api/config');
  const language = useLanguage();
  const locale = fixedLocale ?? language.locale;
  const { common, shell: c } = publicCopy[locale];
  const href = (path: string) => languageUrl(path, locale);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <>
      <title>{title ?? `OZQARA — ${common.signature}`}</title>
      <meta name="description" content={description ?? publicCopy[locale].home.description} />
      <a className="skip-link" href="#conteudo">
        {c.skip}
      </a>
      {data?.demo && (
        <div className="demo-bar">
          {c.demo} <span>· {c.demoDetail}</span>
          <a href="/operacao/">
            {c.team} <ArrowUpRight size={13} />
          </a>
        </div>
      )}
      <header className={styles.header}>
        <div className={`container ${styles.row}`}>
          <Brand locale={locale} />
          {!quiet && (
            <>
              <div className={styles.headerActions}>
                <nav className={styles.desktop} aria-label={c.navigation}>
                  <a href={href('/#a-revista')}>{c.magazine}</a>
                  <a href={href('/edicoes/')}>{c.issues}</a>
                  <a href={href('/edicoes/#conecte-se')}>
                    {c.connect} <ArrowUpRight size={15} />
                  </a>
                </nav>
                <label className={styles.localeControl}>
                  <Globe2 size={16} aria-hidden="true" />
                  <select
                    aria-label={common.language}
                    value={locale}
                    onChange={(event) => language.change(event.target.value as Locale)}
                  >
                    {locales.map((value) => (
                      <option key={value} value={value} lang={value} title={localeNames[value]}>
                        {value.toUpperCase()}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  className={`icon-button ${styles.toggle}`}
                  aria-label={open ? c.close : c.open}
                  aria-expanded={open}
                  aria-controls="menu-movel"
                  onClick={() => setOpen(!open)}
                >
                  {open ? <X /> : <Menu />}
                </button>
              </div>
            </>
          )}
          {quiet && <span className="micro wine">{c.space}</span>}
        </div>
        {open && (
          <nav
            id="menu-movel"
            className={styles.mobile}
            aria-label={c.mobileNavigation}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setOpen(false);
                document.querySelector<HTMLButtonElement>('[aria-controls="menu-movel"]')?.focus();
              }
            }}
          >
            <a href={href('/#a-revista')} onClick={() => setOpen(false)}>
              {c.magazine}
            </a>
            <a href={href('/edicoes/')}>{c.issues}</a>
            <a href={href('/edicoes/#conecte-se')}>{c.connect}</a>
          </nav>
        )}
      </header>
      <main id="conteudo">
        {children}
        <noscript
          id="public-reading"
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: '' }}
        />
      </main>
      <footer className={styles.footer}>
        <div className="container">
          <div className={styles.footerTop}>
            <div>
              <Brand locale={locale} />
              <p className="serif">{common.signature}</p>
            </div>
            <p>
              {c.lasting}
              <br />
              {c.connections}
            </p>
            <a className="text-link" href={href('/edicoes/')}>
              {c.explore} <ArrowRight size={17} />
            </a>
          </div>
          <div className={styles.footerBottom}>
            <span>OZQARA · {c.digital}</span>
            <a href={href('/tessa-valcour/')}>Tessa Valcour · {c.virtualAssistant}</a>
            <a href={href('/privacidade/')}>{c.privacy}</a>
            <span>{c.psalm}</span>
          </div>
        </div>
      </footer>
    </>
  );
}
export function Notice({
  children,
  kind = 'info',
}: {
  children: React.ReactNode;
  kind?: 'info' | 'error' | 'success';
}) {
  return (
    <div className={`notice ${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}
export function Loading() {
  const { locale } = useLanguage();
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      {publicCopy[locale].common.loading}
    </div>
  );
}
export function Empty({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="empty">
      <Mark size={48} />
      <h2>{title}</h2>
      <p>{children}</p>
    </div>
  );
}
