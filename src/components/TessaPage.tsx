'use client';

import { ArrowDownRight, ArrowUpRight, Mail } from 'lucide-react';
import { Shell, Mark } from './Shell';
import { useLanguage } from './SiteLanguage';
import { tessaCopy } from '@/lib/tessa-copy';
import styles from './tessa.module.css';

export function TessaPage() {
  const { locale, href } = useLanguage();
  const c = tessaCopy[locale];
  return (
    <Shell title={`Tessa Valcour · OZQARA`} description={c.lead}>
      <article className={styles.page}>
        <section className={`container ${styles.hero}`} aria-labelledby="tessa-title">
          <div className={styles.introduction}>
            <p className="micro wine">{c.eyebrow}</p>
            <h1 id="tessa-title">
              Tessa
              <br />
              <em>Valcour.</em>
            </h1>
            <p className={styles.role}>{c.role}</p>
            <p className={styles.lead}>{c.lead}</p>
            <p className={styles.intro}>{c.intro}</p>
            <div className={styles.actions}>
              <a className="button" href="mailto:tessa@ozqara.com">
                <Mail size={17} />
                {c.contact}
              </a>
              <a className="text-link" href="#meu-papel">
                {c.discover}
                <ArrowDownRight size={17} />
              </a>
            </div>
          </div>
          <figure className={styles.portrait}>
            <div className={styles.portraitFrame}>
              <img
                src="/characters/tessa-valcour/portrait-v001.webp"
                alt={c.portraitAlt}
                width="900"
                height="1200"
                fetchPriority="high"
              />
              <div className={styles.portraitSignature} aria-hidden="true">
                <Mark size={24} />
                <span>OZQARA</span>
              </div>
            </div>
            <figcaption>
              <span>{c.disclosure}</span>
              <p>{c.portraitCaption}</p>
            </figcaption>
          </figure>
        </section>

        <div className={`container ${styles.identityStrip}`}>
          {c.identity.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </div>

        <section
          id="quem-somos"
          className={`container ${styles.editorialSection}`}
          aria-labelledby="about-title"
        >
          <div>
            <p className="micro wine">{c.aboutLabel}</p>
            <h2 id="about-title">{c.aboutTitle}</h2>
          </div>
          <div className={styles.prose}>
            {c.about.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section id="meu-papel" className={styles.roleSection} aria-labelledby="role-title">
          <div className="container">
            <div className={styles.sectionHeading}>
              <p className="micro wine">{c.roleLabel}</p>
              <h2 id="role-title">{c.roleTitle}</h2>
            </div>
            <div className={styles.responsibilities}>
              {c.responsibilities.map((item, index) => (
                <div key={item.title}>
                  <span className={styles.number}>0{index + 1}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={`container ${styles.personality}`} aria-labelledby="personality-title">
          <div className={styles.sectionHeading}>
            <p className="micro wine">{c.personalityLabel}</p>
            <h2 id="personality-title">{c.personalityTitle}</h2>
            <p>{c.personalityIntro}</p>
          </div>
          <div className={styles.traits}>
            {c.traits.map((item, index) => (
              <div key={item.title}>
                <span className={styles.traitNumber}>0{index + 1}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className={styles.quote}>
          <div className="container">
            <Mark size={34} />
            <blockquote>{c.quote}</blockquote>
            <p>
              Tessa Valcour <span>· OZQARA</span>
            </p>
          </div>
        </aside>

        <section
          className={`container ${styles.editorialSection}`}
          aria-labelledby="transparency-title"
        >
          <div>
            <p className="micro wine">{c.transparencyLabel}</p>
            <h2 id="transparency-title">{c.transparencyTitle}</h2>
          </div>
          <div className={styles.prose}>
            {c.transparency.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </section>

        <section className={`container ${styles.faq}`} aria-labelledby="faq-title">
          <h2 id="faq-title" className="micro wine">
            {c.faqLabel}
          </h2>
          <div>
            {c.questions.map((item) => (
              <details key={item.question}>
                <summary>
                  {item.question}
                  <span aria-hidden="true">+</span>
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className={styles.contact} aria-labelledby="contact-title">
          <div className="container">
            <p className="micro wine">OZQARA · TESSA VALCOUR</p>
            <h2 id="contact-title">{c.contactTitle}</h2>
            <p>{c.contactText}</p>
            <a className={styles.email} href="mailto:tessa@ozqara.com">
              tessa@ozqara.com
              <ArrowUpRight size={22} />
            </a>
            <a className="text-link" href={href('/privacidade/')}>
              {c.privacy}
              <ArrowUpRight size={16} />
            </a>
          </div>
        </section>
      </article>
    </Shell>
  );
}
