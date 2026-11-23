'use client';
import { useState } from 'react';
import { ArrowUpRight, Menu, X, ArrowRight } from 'lucide-react';
import type { PublicConfig, Locale } from '@/domain/model';
import { useResource } from '@/lib/api';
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
export function Brand() {
  return (
    <a className={styles.brand} href="/" aria-label="OZQARA, início">
      <Mark />
      <span>OZQARA</span>
    </a>
  );
}
export function Shell({
  children,
  quiet = false,
  locale = 'pt',
}: {
  children: React.ReactNode;
  quiet?: boolean;
  locale?: Locale;
}) {
  const [open, setOpen] = useState(false);
  const { data } = useResource<PublicConfig>('/api/config');
  const c = {
    pt: {
      skip: 'Ir para o conteúdo',
      magazine: 'A revista',
      issues: 'Edições',
      connect: 'Conecte-se',
      space: 'UM ESPAÇO PARA SUA HISTÓRIA',
      lasting: 'Histórias que ficam.',
      connections: 'Conexões que continuam.',
      explore: 'Explore a revista',
      privacy: 'Privacidade e autorizações',
      digital: 'Revista digital',
      open: 'Abrir menu',
      close: 'Fechar menu',
    },
    en: {
      skip: 'Skip to content',
      magazine: 'The magazine',
      issues: 'Issues',
      connect: 'Connect',
      space: 'A PLACE FOR YOUR STORY',
      lasting: 'Stories that endure.',
      connections: 'Connections that continue.',
      explore: 'Explore the magazine',
      privacy: 'Privacy and permissions',
      digital: 'Digital magazine',
      open: 'Open menu',
      close: 'Close menu',
    },
    fr: {
      skip: 'Aller au contenu',
      magazine: 'La revue',
      issues: 'Numéros',
      connect: 'Rencontres',
      space: 'UNE PLACE POUR VOTRE HISTOIRE',
      lasting: 'Des histoires qui restent.',
      connections: 'Des liens qui continuent.',
      explore: 'Découvrir la revue',
      privacy: 'Confidentialité et autorisations',
      digital: 'Revue numérique',
      open: 'Ouvrir le menu',
      close: 'Fermer le menu',
    },
  }[locale];
  return (
    <>
      <a className="skip-link" href="#conteudo">
        {c.skip}
      </a>
      {data?.demo && (
        <div className="demo-bar">
          Ambiente local de validação <span>· Conteúdo demonstrativo, sem cobrança real</span>
          <a href="/operacao/">
            Console da equipe <ArrowUpRight size={13} />
          </a>
        </div>
      )}
      <header className={styles.header}>
        <div className={`container ${styles.row}`}>
          <Brand />
          {!quiet && (
            <>
              <nav className={styles.desktop} aria-label="Principal">
                <a href="/#a-revista">{c.magazine}</a>
                <a href="/edicoes/">{c.issues}</a>
                <a href="/edicoes/#conecte-se">
                  {c.connect} <ArrowUpRight size={15} />
                </a>
              </nav>
              <button
                className={`icon-button ${styles.toggle}`}
                aria-label={open ? c.close : c.open}
                aria-expanded={open}
                aria-controls="menu-movel"
                onClick={() => setOpen(!open)}
              >
                {open ? <X /> : <Menu />}
              </button>
            </>
          )}
          {quiet && <span className="micro wine">{c.space}</span>}
        </div>
        {open && (
          <nav
            id="menu-movel"
            className={styles.mobile}
            aria-label="Principal no celular"
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                setOpen(false);
                document.querySelector<HTMLButtonElement>('[aria-controls="menu-movel"]')?.focus();
              }
            }}
          >
            <a href="/#a-revista" onClick={() => setOpen(false)}>
              {c.magazine}
            </a>
            <a href="/edicoes/">{c.issues}</a>
            <a href="/edicoes/#conecte-se">{c.connect}</a>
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
              <Brand />
              <p className="serif">Força que encontra voz.</p>
            </div>
            <p>
              {c.lasting}
              <br />
              {c.connections}
            </p>
            <a className="text-link" href="/edicoes/">
              {c.explore} <ArrowRight size={17} />
            </a>
          </div>
          <div className={styles.footerBottom}>
            <span>OZQARA · {c.digital}</span>
            <a href="/privacidade/">{c.privacy}</a>
            <span>Salmo 138:3</span>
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
  return (
    <div className="loading" role="status">
      <span className="spinner" />
      Preparando este espaço…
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
