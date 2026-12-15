'use client';
import { useEffect, useMemo, useState } from 'react';
import MiniSearch from 'minisearch';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Search,
  Globe2,
  Clock3,
  Link2,
  Check,
} from 'lucide-react';
import { Shell, Empty, Loading, Notice, Mark } from './Shell';
import { type Locale, type PublicArticle, locales, localeNames } from '@/domain/model';
import { personUrl, storyUrl, useQuery, useResource } from '@/lib/api';
import home from './home.module.css';
import { useLanguage } from './SiteLanguage';
import { publicCopy } from '@/lib/public-copy';

const copy = {
  pt: {
    article: 'Uma história, muitas conexões.',
    read: 'Ler matéria em PDF',
    language: 'Idioma de leitura',
    about: 'Sobre esta história',
    person: 'Conheça a pessoa',
    topics: 'Assuntos',
    free: 'Leitura gratuita',
    edition: 'Primeira edição',
    share: 'Copiar link',
    copied: 'Link copiado',
    waiting: 'Uma história está sendo preparada.',
    waitText:
      'Este espaço está reservado para uma voz que vai permanecer. No lançamento da edição, a matéria estará disponível neste mesmo endereço.',
    back: 'Conheça a revista',
    reading: 'A leitura completa está no PDF, no idioma selecionado.',
  },
  en: {
    article: 'One story, many connections.',
    read: 'Read the article PDF',
    language: 'Reading language',
    about: 'About this story',
    person: 'Meet the person',
    topics: 'Topics',
    free: 'Free to read',
    edition: 'First issue',
    share: 'Copy link',
    copied: 'Link copied',
    waiting: 'A story is taking shape.',
    waitText:
      'This space is reserved for a voice that will endure. When the issue launches, the story will be available at this same address.',
    back: 'Discover the magazine',
    reading: 'The complete story is available in the PDF, in your selected language.',
  },
  fr: {
    article: 'Une histoire, de nouvelles rencontres.',
    read: 'Lire l’article en PDF',
    language: 'Langue de lecture',
    about: 'À propos de cette histoire',
    person: 'Découvrir la personne',
    topics: 'Thèmes',
    free: 'Lecture gratuite',
    edition: 'Premier numéro',
    share: 'Copier le lien',
    copied: 'Lien copié',
    waiting: 'Une histoire prend forme.',
    waitText:
      'Cet espace est réservé à une voix qui restera. Lors du lancement du numéro, l’article sera disponible à cette même adresse.',
    back: 'Découvrir la revue',
    reading: 'Le récit complet est disponible en PDF, dans la langue sélectionnée.',
  },
};
function Language({ locale, change }: { locale: Locale; change: (value: Locale) => void }) {
  return (
    <div className="language-select" role="group" aria-label={copy[locale].language}>
      {locales.map((value) => (
        <button
          key={value}
          type="button"
          lang={value}
          aria-pressed={locale === value}
          onClick={() => change(value)}
        >
          {localeNames[value]}
        </button>
      ))}
    </div>
  );
}
function useCatalog() {
  return useResource<{ articles: PublicArticle[] }>('/api/catalog');
}
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function StoryCard({ article, locale }: { article: PublicArticle; locale: Locale }) {
  const version = article.versions[locale] ?? article.versions.en;
  const c = publicCopy[locale].common;
  return (
    <a className="story-card" href={`${storyUrl(article.id)}?lang=${locale}`}>
      <div className="micro muted">{article.area || c.storyCategory}</div>
      <h3>{version?.title}</h3>
      <p>{version?.summary}</p>
      <div className="chips">
        {article.subjects.slice(0, 2).map((subject) => (
          <span key={subject} className="pill">
            {subject}
          </span>
        ))}
      </div>
      <span className="text-link">
        {c.discoverStory} <ArrowUpRight size={17} />
      </span>
    </a>
  );
}

export function Home() {
  const { locale, href } = useLanguage();
  const p = publicCopy[locale];
  const { data } = useCatalog();
  const articles = data?.articles ?? [];
  return (
    <Shell>
      <div className={home.opening}>
        <div className={home.hero}>
          <div className={`container ${home.heroGrid}`}>
            <div className={home.heroCopy}>
              <div className={`eyebrow ${home.heroEyebrow}`}>{p.home.eyebrow}</div>
              <div className={home.heroBody}>
                <h1>
                  {p.home.title} <em>{p.home.titleEm}</em>
                </h1>
                <p>{p.home.description}</p>
                <div className="actions">
                  <a
                    className="button"
                    href={href(articles.length ? '/edicoes/edicao-01/' : '#a-revista')}
                  >
                    {articles.length ? p.home.readIssue : p.home.discover} <ArrowRight size={17} />
                  </a>
                  <a className="text-link" href={href('/edicoes/#conecte-se')}>
                    {p.home.connect} <ArrowUpRight size={16} />
                  </a>
                </div>
                <div className={home.heroFoot}>
                  <span>{p.home.free}</span>
                  <span>PORTUGUÊS · ENGLISH · FRANÇAIS</span>
                </div>
              </div>
            </div>
            <div className={home.coverScene}>
              <div className={home.coverTag}>{p.home.voice}</div>
              <div className={home.cover}>
                <div className={home.coverMasthead}>OZQARA</div>
                <div className={home.coverSub}>{p.common.signature.toLocaleUpperCase(locale)}</div>
                <div className={home.coverArt}>
                  <Mark size={225} />
                  <div className={home.orbit} />
                </div>
                <div className={home.coverTitle}>
                  {p.home.beyond}
                  <br />
                  <em>{p.home.beyondEm}</em>
                </div>
                <div className={home.coverBottom}>
                  <span>
                    {p.home.issue}
                    <br />
                    {articles.length ? p.home.demo : p.home.preparing}
                  </span>
                  <span>
                    {p.home.continuing[0]}
                    <br />
                    {p.home.continuing[1]}
                  </span>
                </div>
              </div>
              <span className={home.coverNote}>{p.home.note}</span>
            </div>
          </div>
        </div>
        <div className={home.manifestBand}>
          <div className="container">
            <span>
              OZ <small>{p.common.strength.toLocaleUpperCase(locale)}</small>
            </span>
            <div />
            <span>
              QARA <small>{p.common.call.toLocaleUpperCase(locale)}</small>
            </span>
            <p>
              {p.home.meaning[0]}
              <br />
              {p.home.meaning[1]}
            </p>
          </div>
        </div>
      </div>
      <section id="a-revista" className="section">
        <div className={`container ${home.aboutGrid}`}>
          <div>
            <div className="eyebrow">{p.home.aboutEyebrow}</div>
            <h2>
              {p.home.aboutTitle[0]}
              <br />
              <em>{p.home.aboutTitle[1]}</em>
            </h2>
          </div>
          <div>
            <p className={home.aboutLead}>{p.home.aboutLead}</p>
            <p className="muted">{p.home.aboutText}</p>
            <p className="muted">{p.home.aboutEnd}</p>
            <div className={home.signature}>
              <Mark size={22} />
              <span>{p.common.signature}</span>
            </div>
          </div>
        </div>
      </section>
      <section className={home.issueSection}>
        <div className="container">
          <div className="section-title-row">
            <div>
              <div className="eyebrow">{p.home.remain}</div>
              <h2>
                {p.home.possibilities[0]}
                <br />
                {p.home.possibilities[1]}
              </h2>
            </div>
            <a className="text-link" href={href('/edicoes/')}>
              {p.home.allIssues} <ArrowRight size={17} />
            </a>
          </div>
          {articles.length ? (
            <div className="grid">
              {articles.slice(0, 3).map((article) => (
                <StoryCard article={article} key={article.id} locale={locale} />
              ))}
            </div>
          ) : (
            <div className={home.preparing}>
              <span className={home.issueNumber}>01</span>
              <div>
                <div className="micro wine">{p.home.firstIssue}</div>
                <h3>{p.home.storiesComing}</h3>
                <p>{p.home.preparingText}</p>
              </div>
              <BookOpen size={45} />
            </div>
          )}
        </div>
      </section>
      <section className={`section ${home.connect}`}>
        <div className="container">
          <div className="eyebrow">{p.home.connectEyebrow}</div>
          <h2>
            {p.home.connectTitle}
            <br />
            {p.home.connectStart} <em>{p.home.connectEm}</em>
          </h2>
          <p>
            {p.home.connectLead}
            <br />
            {p.home.connectText}
          </p>
          <a className="button secondary" href={href('/edicoes/#conecte-se')}>
            {p.home.exploreConnections} <ArrowUpRight size={17} />
          </a>
          <div className={home.endLine}>
            {p.home.closing.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>
        </div>
      </section>
    </Shell>
  );
}
export function Editions() {
  const { data, error } = useCatalog();
  const { locale, change, href } = useLanguage();
  const p = publicCopy[locale];
  const [query, setQuery] = useState('');
  useEffect(() => {
    setQuery(new URL(location.href).searchParams.get('q') ?? '');
  }, []);
  const articles = data?.articles ?? [];
  const results = useMemo(() => {
    if (!query.trim()) return articles;
    const search = new MiniSearch<PublicArticle & { search: string }>({
      fields: ['search'],
      storeFields: ['id'],
      tokenize: (value) => normalize(value).split(/\W+/),
    });
    search.addAll(
      articles.map((article) => ({
        ...article,
        search: `${article.name} ${article.area} ${article.subjects.join(' ')} ${Object.values(
          article.versions
        )
          .map((value) => `${value?.title} ${value?.summary}`)
          .join(' ')}`,
      }))
    );
    const expanded = /^(ti|computacao|programacao|informatica)$/i.test(normalize(query))
      ? `${query} tecnologia technology technologie software`
      : query;
    const ids = new Set(
      search
        .search(expanded, { prefix: true, fuzzy: 0.15, combineWith: 'OR' })
        .map((value) => String(value.id))
    );
    return articles.filter((article) => ids.has(article.id));
  }, [articles, query]);
  const updateQuery = (value: string) => {
    setQuery(value);
    const url = new URL(location.href);
    if (value) url.searchParams.set('q', value);
    else url.searchParams.delete('q');
    url.hash = 'conecte-se';
    history.replaceState({}, '', url);
  };
  return (
    <Shell>
      <div className="page-heading">
        <div className="container">
          <div className="eyebrow">{p.editions.eyebrow}</div>
          <h1>
            {p.editions.title}
            <br />
            <em>{p.editions.titleEm}</em>
          </h1>
          <p>{p.editions.description}</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          <div className="section-title-row">
            <h2>{p.editions.heading}</h2>
            <span className="micro muted">{p.editions.free}</span>
          </div>
          {error && <Notice kind="error">{p.common.error}</Notice>}
          {!data && !error && <Loading />}
          {data &&
            (articles.length ? (
              <a className={home.editionStrip} href={href('/edicoes/edicao-01/')}>
                <div className={home.miniCover}>
                  OZQARA
                  <span>
                    {p.home.beyond}
                    <br />
                    {p.home.beyondEm}
                  </span>
                  <small>01 / {p.editions.demo}</small>
                </div>
                <div>
                  <div className="eyebrow">{p.editions.digitalIssue}</div>
                  <h3>
                    {p.home.beyond} {p.home.beyondEm}
                  </h3>
                  <p>{p.editions.issueText}</p>
                  <span className="text-link">
                    {p.editions.openIssue} <ArrowRight size={17} />
                  </span>
                </div>
                <ArrowUpRight size={28} />
              </a>
            ) : (
              <Empty title={p.editions.preparingTitle}>{p.editions.preparingText}</Empty>
            ))}
        </div>
      </section>
      <section id="conecte-se" className={home.searchSection}>
        <div className="container">
          <div className="eyebrow">{p.home.connectEyebrow}</div>
          <div className="section-title-row">
            <div>
              <h2>{p.editions.connectTitle}</h2>
              <p className="muted">{p.editions.connectText}</p>
            </div>
            <Language locale={locale} change={change} />
          </div>
          <form className="search-form" onSubmit={(event) => event.preventDefault()} role="search">
            <input
              aria-label={p.editions.searchLabel}
              placeholder={p.editions.placeholder}
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
            />
            <button aria-label={p.editions.search}>
              <Search size={22} />
            </button>
          </form>
          <div className="results-info" aria-live="polite">
            {results.length} {results.length === 1 ? p.editions.resultOne : p.editions.resultMany}
            {query && (
              <>
                {' '}
                {p.editions.resultFor} “{query}”
              </>
            )}
          </div>
          {results.length ? (
            <div className="grid">
              {results.map((article) => (
                <StoryCard key={article.id} article={article} locale={locale} />
              ))}
            </div>
          ) : (
            data && (
              <p className="muted">
                {articles.length ? p.editions.noResults : p.editions.emptyDirectory}
              </p>
            )
          )}
          <a className="text-link" href={href('/assuntos/')}>
            {p.editions.exploreTopics} <ArrowRight size={17} />
          </a>
        </div>
      </section>
    </Shell>
  );
}
export function Edition() {
  const { data, error } = useCatalog();
  const { locale, change, href } = useLanguage();
  const p = publicCopy[locale];
  const articles = data?.articles ?? [];
  return (
    <Shell>
      <div className="page-heading">
        <div className="container">
          <div className="breadcrumb">
            <a href={href('/edicoes/')}>{p.editions.heading}</a> / 01
          </div>
          <div className="eyebrow">{p.home.firstIssue}</div>
          <h1>
            {p.home.beyond} <em>{p.home.beyondEm}</em>
          </h1>
          <p>{p.edition.description}</p>
          <Language locale={locale} change={change} />
        </div>
      </div>
      <section className="section">
        <div className="container">
          {error && <Notice kind="error">{p.common.error}</Notice>}
          {!data && !error && <Loading />}
          {data &&
            (articles.length ? (
              <>
                <div className="section-title-row">
                  <h2>{p.edition.inIssue}</h2>
                  <a
                    className="button"
                    href={`/api/edition/pdf?lang=${locale}`}
                    target="_blank"
                    rel="noopener"
                  >
                    {p.edition.read} <BookOpen size={17} />
                  </a>
                </div>
                <div className="grid">
                  {articles.map((article) => (
                    <StoryCard key={article.id} article={article} locale={locale} />
                  ))}
                </div>
              </>
            ) : (
              <Empty title={p.edition.preparingTitle}>{p.edition.preparingText}</Empty>
            ))}
        </div>
      </section>
    </Shell>
  );
}
export function Article() {
  const id = useQuery('id');
  const { locale, change, href } = useLanguage();
  const p = publicCopy[locale];
  const [copied, setCopied] = useState(false);
  const { data, error } = useResource<
    { status: 'waiting'; name: string | null } | { status: 'published'; article: PublicArticle }
  >(id ? `/api/stories/${encodeURIComponent(id)}` : null);
  const c = copy[locale];
  const article = data?.status === 'published' ? data.article : null;
  const version = article?.versions[locale] ?? article?.versions.en;
  return (
    <Shell
      locale={locale}
      {...(version ? { title: `${version.title} · OZQARA`, description: version.summary } : {})}
    >
      {error ? (
        <section className="section container">
          <Notice kind="error">{p.common.error}</Notice>
          <a href={href('/edicoes/')}>{p.common.viewIssues}</a>
        </section>
      ) : id === '' ? (
        <section className="section container">
          <Empty title={p.common.missingStoryTitle}>{p.common.missingStoryText}</Empty>
        </section>
      ) : !data ? (
        <Loading />
      ) : data.status === 'waiting' ? (
        <div className="waiting" lang={locale}>
          <Clock3 size={40} />
          <div className="eyebrow">OZQARA · {c.edition}</div>
          <h1>{c.waiting}</h1>
          {data.name && <p className="serif wine">{data.name}</p>}
          <p>{c.waitText}</p>
          <Language locale={locale} change={change} />
          <a className="text-link" href={href('/')}>
            {c.back} <ArrowRight size={16} />
          </a>
        </div>
      ) : (
        article &&
        version && (
          <div className="container" lang={locale}>
            <div className="article-layout">
              <article className="article-copy">
                <div className="breadcrumb">
                  <a href={href('/edicoes/')}>OZQARA</a> / {c.edition}
                </div>
                <div className="eyebrow">{article.area || c.article}</div>
                <h1>{version.title}</h1>
                <p className="serif wine">{article.name}</p>
                <p className="lead">{version.summary}</p>
                {article.photoCredit && (
                  <figure className="editorial-photo">
                    <img
                      src={`/api/stories/${article.id}/photo`}
                      alt={version.caption || article.name}
                    />
                    <figcaption>
                      {version.caption} · {p.common.photo}: {article.photoCredit}
                    </figcaption>
                  </figure>
                )}
                <p className="muted">{c.reading}</p>
                <a
                  className="button"
                  href={`/api/stories/${article.id}/pdf?lang=${locale}`}
                  target="_blank"
                  rel="noopener"
                >
                  {c.read} <BookOpen size={17} />
                </a>
                <hr className="divider" />
                <div className="chips">
                  {article.subjects.map((topic) => (
                    <a
                      className="pill"
                      key={topic}
                      href={href(`/assuntos/${encodeURIComponent(topic)}/`)}
                    >
                      {topic}
                    </a>
                  ))}
                </div>
              </article>
              <aside className="article-aside">
                <h2>{c.about}</h2>
                <label className="micro muted">{c.language}</label>
                <Language locale={locale} change={change} />
                <dl>
                  <dt>{c.edition}</dt>
                  <dd>OZQARA · 01</dd>
                  <dt>{c.topics}</dt>
                  <dd>{article.subjects.join(' · ')}</dd>
                  <dt>
                    <Globe2 size={14} /> PT · EN · FR
                  </dt>
                  <dd>{c.free}</dd>
                </dl>
                {article.profileAllowed && (
                  <a className="text-link" href={href(personUrl(article.id))}>
                    {c.person} <ArrowUpRight size={16} />
                  </a>
                )}
                <button
                  className="button secondary small"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(location.href);
                      setCopied(true);
                    } catch {
                      window.prompt(c.share, location.href);
                    }
                  }}
                >
                  {copied ? <Check size={16} /> : <Link2 size={16} />} {copied ? c.copied : c.share}
                </button>
              </aside>
            </div>
          </div>
        )
      )}
    </Shell>
  );
}
export function People() {
  const id = useQuery('id');
  const { data, error } = useCatalog();
  const { locale, change, href } = useLanguage();
  const p = publicCopy[locale];
  const article = data?.articles.find((row) => row.id === id && row.profileAllowed);
  return (
    <Shell>
      <section className="section">
        <div className="container">
          {error && <Notice kind="error">{p.common.error}</Notice>}
          {!data ? (
            <Loading />
          ) : !article ? (
            <Empty title={p.people.unavailable}>{p.people.unavailableText}</Empty>
          ) : (
            <>
              <div className="avatar">{article.name.slice(0, 1)}</div>
              <div className="page-heading">
                <div className="eyebrow">
                  {p.home.connectEyebrow} · {article.area}
                </div>
                <h1>{article.name}</h1>
                <Language locale={locale} change={change} />
                {article.contact && (
                  <p>
                    <a
                      className="text-link"
                      href={article.contact}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {p.people.contact} <ArrowUpRight size={17} />
                    </a>
                  </p>
                )}
              </div>
              <div className="section-title-row">
                <h2>{p.people.story}</h2>
              </div>
              <div className="grid">
                <StoryCard article={article} locale={locale} />
              </div>
            </>
          )}
        </div>
      </section>
    </Shell>
  );
}
export function Subjects({ individual = false }: { individual?: boolean }) {
  const requested = useQuery('assunto');
  const { data, error } = useCatalog();
  const { locale, href } = useLanguage();
  const p = publicCopy[locale];
  const articles = data?.articles ?? [];
  const topics = [...new Set(articles.flatMap((article) => article.subjects))].sort((a, b) =>
    a.localeCompare(b, locale)
  );
  const filtered = individual
    ? articles.filter((article) =>
        article.subjects.some((value) => normalize(value) === normalize(requested ?? ''))
      )
    : [];
  return (
    <Shell>
      <div className="page-heading">
        <div className="container">
          <div className="eyebrow">{p.subjects.eyebrow}</div>
          <h1>{individual ? requested || p.subjects.topic : p.subjects.title}</h1>
          <p>{p.subjects.description}</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {error && <Notice kind="error">{p.common.error}</Notice>}
          {!data ? (
            <Loading />
          ) : individual ? (
            filtered.length ? (
              <div className="grid">
                {filtered.map((article) => (
                  <StoryCard article={article} key={article.id} locale={locale} />
                ))}
              </div>
            ) : (
              <Empty title={p.subjects.waitingTitle}>{p.subjects.waitingText}</Empty>
            )
          ) : topics.length ? (
            <div className="grid">
              {topics.map((topic) => (
                <a
                  className="story-card"
                  key={topic}
                  href={href(`/assuntos/${encodeURIComponent(topic)}/`)}
                >
                  <h3>{topic}</h3>
                  <span className="text-link">
                    {p.common.explore} <ArrowRight size={16} />
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <Empty title={p.subjects.indexTitle}>{p.subjects.indexText}</Empty>
          )}
        </div>
      </section>
    </Shell>
  );
}
export function Privacy() {
  const { locale } = useLanguage();
  const p = publicCopy[locale];
  return (
    <Shell>
      <section className="section">
        <div className="container narrow prose">
          <div className="eyebrow">{p.privacy.eyebrow}</div>
          <h1>{p.privacy.title}</h1>
          <Notice>{p.privacy.notice}</Notice>
          {p.privacy.sections.map((section) => (
            <section key={section.title}>
              <h2>{section.title}</h2>
              <p>{section.text}</p>
            </section>
          ))}
        </div>
      </section>
    </Shell>
  );
}
