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
import {
  type Locale,
  type PublicArticle,
  locales,
  localeNames,
  resolveLocale,
} from '@/domain/model';
import { personUrl, storyUrl, useQuery, useResource } from '@/lib/api';
import home from './home.module.css';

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
export function useLanguage() {
  const [locale, setLocale] = useState<Locale>('en');
  useEffect(() => {
    const requested = new URL(location.href).searchParams.get('lang');
    const language =
      requested && locales.includes(requested as Locale)
        ? (requested as Locale)
        : resolveLocale(navigator.languages ?? [navigator.language]);
    setLocale(language);
    document.documentElement.lang = language;
  }, []);
  const change = (language: Locale) => {
    setLocale(language);
    document.documentElement.lang = language;
    const url = new URL(location.href);
    url.searchParams.set('lang', language);
    history.replaceState({}, '', url);
  };
  return { locale, change };
}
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
function StoryCard({ article, locale = 'pt' }: { article: PublicArticle; locale?: Locale }) {
  const version = article.versions[locale] ?? article.versions.en;
  return (
    <a className="story-card" href={`${storyUrl(article.id)}?lang=${locale}`}>
      <div className="micro muted">{article.area || 'Histórias e recomeços'}</div>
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
        {locale === 'pt'
          ? 'Conhecer a história'
          : locale === 'fr'
            ? 'Découvrir l’histoire'
            : 'Discover the story'}{' '}
        <ArrowUpRight size={17} />
      </span>
    </a>
  );
}

export function Home() {
  const { data } = useCatalog();
  const articles = data?.articles ?? [];
  return (
    <Shell>
      <div className={home.opening}>
        <div className={home.hero}>
          <div className={`container ${home.heroGrid}`}>
            <div className={home.heroCopy}>
              <div className={`eyebrow ${home.heroEyebrow}`}>
                REVISTA DIGITAL · HISTÓRIAS E CONEXÕES
              </div>
              <div className={home.heroBody}>
                <h1>
                  Há força em toda voz que decide <em>não desaparecer.</em>
                </h1>
                <p>
                  Uma revista sobre pessoas, recomeços e o que acontece quando uma história encontra
                  espaço para continuar.
                </p>
                <div className="actions">
                  <a
                    className="button"
                    href={articles.length ? '/edicoes/edicao-01/' : '#a-revista'}
                  >
                    {articles.length ? 'Ler a edição' : 'Conhecer a revista'}{' '}
                    <ArrowRight size={17} />
                  </a>
                  <a className="text-link" href="/edicoes/#conecte-se">
                    Encontre conexões <ArrowUpRight size={16} />
                  </a>
                </div>
                <div className={home.heroFoot}>
                  <span>LEITURA GRATUITA</span>
                  <span>PORTUGUÊS · ENGLISH · FRANÇAIS</span>
                </div>
              </div>
            </div>
            <div className={home.coverScene}>
              <div className={home.coverTag}>UMA VOZ QUE PERSISTE</div>
              <div className={home.cover}>
                <div className={home.coverMasthead}>OZQARA</div>
                <div className={home.coverSub}>FORÇA QUE ENCONTRA VOZ.</div>
                <div className={home.coverArt}>
                  <Mark size={225} />
                  <div className={home.orbit} />
                </div>
                <div className={home.coverTitle}>
                  Além do
                  <br />
                  <em>que se vê.</em>
                </div>
                <div className={home.coverBottom}>
                  <span>
                    EDIÇÃO 01
                    <br />
                    {articles.length ? 'ENSAIO DE LEITURA' : 'EM PREPARAÇÃO'}
                  </span>
                  <span>
                    HISTÓRIAS
                    <br />
                    QUE CONTINUAM
                  </span>
                </div>
              </div>
              <span className={home.coverNote}>Um espaço para ser visto por inteiro.</span>
            </div>
          </div>
        </div>
        <div className={home.manifestBand}>
          <div className="container">
            <span>
              OZ <small>FORÇA</small>
            </span>
            <div />
            <span>
              QARA <small>CHAMAR · ERGUER A VOZ</small>
            </span>
            <p>
              O encontro entre a força
              <br />e a coragem de se fazer ouvir.
            </p>
          </div>
        </div>
      </div>
      <section id="a-revista" className="section">
        <div className={`container ${home.aboutGrid}`}>
          <div>
            <div className="eyebrow">A REVISTA</div>
            <h2>
              A pessoa antes
              <br />
              <em>do rótulo.</em>
            </h2>
          </div>
          <div>
            <p className={home.aboutLead}>
              Por trás de uma profissão, de uma mudança de país ou de um novo começo, existe uma
              pessoa inteira.
            </p>
            <p className="muted">
              A OZQARA nasce para dar espaço a essas histórias. Quem chegou. Quem começou. Quem
              ainda está tentando. Uma revista sobre trabalho, empreendedorismo, fé e as muitas
              maneiras de reconstruir a própria vida.
            </p>
            <p className="muted">
              Porque uma história pode despertar outra. E uma conexão pode abrir uma porta.
            </p>
            <div className={home.signature}>
              <Mark size={22} />
              <span>Força que encontra voz.</span>
            </div>
          </div>
        </div>
      </section>
      <section className={home.issueSection}>
        <div className="container">
          <div className="section-title-row">
            <div>
              <div className="eyebrow">AS HISTÓRIAS PERMANECEM</div>
              <h2>
                Uma edição.
                <br />
                Muitas possibilidades.
              </h2>
            </div>
            <a className="text-link" href="/edicoes/">
              Todas as edições <ArrowRight size={17} />
            </a>
          </div>
          {articles.length ? (
            <div className="grid">
              {articles.slice(0, 3).map((article) => (
                <StoryCard article={article} key={article.id} />
              ))}
            </div>
          ) : (
            <div className={home.preparing}>
              <span className={home.issueNumber}>01</span>
              <div>
                <div className="micro wine">PRIMEIRA EDIÇÃO</div>
                <h3>As primeiras histórias estão a caminho.</h3>
                <p>
                  Estamos preparando uma edição para ler com tempo e revisitar quando fizer sentido.
                  Ela será gratuita, aqui.
                </p>
              </div>
              <BookOpen size={45} />
            </div>
          )}
        </div>
      </section>
      <section className={`section ${home.connect}`}>
        <div className="container">
          <div className="eyebrow">CONECTE-SE</div>
          <h2>
            Talvez a próxima oportunidade
            <br />
            comece com <em>uma história.</em>
          </h2>
          <p>
            Encontre pessoas por assunto, profissão ou área de atuação.
            <br />
            Conheça o que elas fazem e as histórias que as trouxeram até aqui.
          </p>
          <a className="button secondary" href="/edicoes/#conecte-se">
            Explorar conexões <ArrowUpRight size={17} />
          </a>
          <div className={home.endLine}>
            <span>HISTÓRIAS REAIS.</span>
            <span>OLHARES INTEIROS.</span>
            <span>CONEXÕES POSSÍVEIS.</span>
          </div>
        </div>
      </section>
    </Shell>
  );
}
export function Editions() {
  const { data, error } = useCatalog();
  const { locale, change } = useLanguage();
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
          <div className="eyebrow">O CATÁLOGO OZQARA</div>
          <h1>
            Histórias para ler.
            <br />
            <em>Vozes para encontrar.</em>
          </h1>
          <p>Uma edição termina na última página. As conexões que ela desperta podem continuar.</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          <div className="section-title-row">
            <h2>Edições</h2>
            <span className="micro muted">LEITURA INTEGRAL GRATUITA</span>
          </div>
          {error && <Notice kind="error">{error}</Notice>}
          {!data && !error && <Loading />}
          {data &&
            (articles.length ? (
              <a className={home.editionStrip} href="/edicoes/edicao-01/">
                <div className={home.miniCover}>
                  OZQARA
                  <span>
                    Além do
                    <br />
                    que se vê.
                  </span>
                  <small>01 / DEMONSTRAÇÃO</small>
                </div>
                <div>
                  <div className="eyebrow">EDIÇÃO DIGITAL · 01</div>
                  <h3>Além do que se vê.</h3>
                  <p>Um convite para conhecer pessoas por inteiro.</p>
                  <span className="text-link">
                    Abrir a edição <ArrowRight size={17} />
                  </span>
                </div>
                <ArrowUpRight size={28} />
              </a>
            ) : (
              <Empty title="Primeira edição em preparação">
                Novas histórias estão a caminho. O catálogo será aberto com o lançamento da primeira
                edição.
              </Empty>
            ))}
        </div>
      </section>
      <section id="conecte-se" className={home.searchSection}>
        <div className="container">
          <div className="eyebrow">CONECTE-SE</div>
          <div className="section-title-row">
            <div>
              <h2>Quem você pode encontrar?</h2>
              <p className="muted">Pesquise por nome, assunto ou pelo que você faz.</p>
            </div>
            <Language locale={locale} change={change} />
          </div>
          <form className="search-form" onSubmit={(event) => event.preventDefault()} role="search">
            <input
              aria-label="Buscar pessoas e histórias"
              placeholder="Ex.: tecnologia, empreendedorismo, recomeços…"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
            />
            <button aria-label="Pesquisar">
              <Search size={22} />
            </button>
          </form>
          <div className="results-info" aria-live="polite">
            {results.length}{' '}
            {results.length === 1 ? 'história encontrada' : 'histórias encontradas'}
            {query && <> para “{query}”</>}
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
                {articles.length
                  ? 'Tente outro nome ou assunto. Você também pode explorar o índice.'
                  : 'As pessoas aparecerão aqui depois da publicação das suas matérias, conforme as autorizações. A primeira edição está aguardando revisão.'}
              </p>
            )
          )}
          <a className="text-link" href="/assuntos/">
            Explorar assuntos <ArrowRight size={17} />
          </a>
        </div>
      </section>
    </Shell>
  );
}
export function Edition() {
  const { data, error } = useCatalog();
  const { locale, change } = useLanguage();
  const articles = data?.articles ?? [];
  return (
    <Shell>
      <div className="page-heading">
        <div className="container">
          <div className="breadcrumb">
            <a href="/edicoes/">Edições</a> / 01
          </div>
          <div className="eyebrow">PRIMEIRA EDIÇÃO</div>
          <h1>
            Além do <em>que se vê.</em>
          </h1>
          <p>Vidas que recomeçam. Histórias que merecem ser encontradas.</p>
          <Language locale={locale} change={change} />
        </div>
      </div>
      <section className="section">
        <div className="container">
          {error && <Notice kind="error">{error}</Notice>}
          {!data && !error && <Loading />}
          {data &&
            (articles.length ? (
              <>
                <div className="section-title-row">
                  <h2>Nesta edição</h2>
                  <a
                    className="button"
                    href={`/api/edition/pdf?lang=${locale}`}
                    target="_blank"
                    rel="noopener"
                  >
                    Ler edição em PDF <BookOpen size={17} />
                  </a>
                </div>
                <div className="grid">
                  {articles.map((article) => (
                    <StoryCard key={article.id} article={article} locale={locale} />
                  ))}
                </div>
              </>
            ) : (
              <Empty title="Esta edição está em preparação">
                Volte no lançamento para conhecer as histórias.
              </Empty>
            ))}
        </div>
      </section>
    </Shell>
  );
}
export function Article() {
  const id = useQuery('id');
  const { locale, change } = useLanguage();
  const [copied, setCopied] = useState(false);
  const { data, error } = useResource<
    { status: 'waiting'; name: string | null } | { status: 'published'; article: PublicArticle }
  >(id ? `/api/stories/${encodeURIComponent(id)}` : null);
  const c = copy[locale];
  const article = data?.status === 'published' ? data.article : null;
  const version = article?.versions[locale] ?? article?.versions.en;
  useEffect(() => {
    if (version?.title) document.title = `${version.title} · OZQARA`;
  }, [version]);
  return (
    <Shell locale={locale}>
      {error ? (
        <section className="section container">
          <Notice kind="error">{error}</Notice>
          <a href="/edicoes/">Ver edições</a>
        </section>
      ) : id === '' ? (
        <section className="section container">
          <Empty title="Cada história tem seu endereço">
            Abra o link da matéria ou encontre uma história no catálogo.
          </Empty>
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
          <a className="text-link" href="/">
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
                  <a href="/edicoes/">OZQARA</a> / {c.edition}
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
                      {version.caption} · Photo: {article.photoCredit}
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
                      href={`/assuntos/${encodeURIComponent(topic)}/`}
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
                  <a className="text-link" href={personUrl(article.id)}>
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
  const { locale, change } = useLanguage();
  const article = data?.articles.find((row) => row.id === id && row.profileAllowed);
  return (
    <Shell>
      <section className="section">
        <div className="container">
          {error && <Notice kind="error">{error}</Notice>}
          {!data ? (
            <Loading />
          ) : !article ? (
            <Empty title="Perfil indisponível">
              Este perfil ainda não foi publicado ou não tem autorização para aparecer no
              Conecte-se.
            </Empty>
          ) : (
            <>
              <div className="avatar">{article.name.slice(0, 1)}</div>
              <div className="page-heading">
                <div className="eyebrow">CONECTE-SE · {article.area}</div>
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
                      Contato autorizado <ArrowUpRight size={17} />
                    </a>
                  </p>
                )}
              </div>
              <div className="section-title-row">
                <h2>Uma história para conhecer</h2>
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
  const { locale } = useLanguage();
  const articles = data?.articles ?? [];
  const topics = [...new Set(articles.flatMap((article) => article.subjects))].sort((a, b) =>
    a.localeCompare(b, 'pt')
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
          <div className="eyebrow">ENCONTRE SEU ASSUNTO</div>
          <h1>{individual ? requested || 'Assunto' : 'Há histórias que se encontram.'}</h1>
          <p>Conheça pessoas e trajetórias a partir do que desperta seu interesse.</p>
        </div>
      </div>
      <section className="section">
        <div className="container">
          {error && <Notice kind="error">{error}</Notice>}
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
              <Empty title="As histórias ainda estão chegando">
                Explore outros assuntos ou volte no lançamento.
              </Empty>
            )
          ) : topics.length ? (
            <div className="grid">
              {topics.map((topic) => (
                <a
                  className="story-card"
                  key={topic}
                  href={`/assuntos/${encodeURIComponent(topic)}/`}
                >
                  <h3>{topic}</h3>
                  <span className="text-link">
                    Explorar <ArrowRight size={16} />
                  </span>
                </a>
              ))}
            </div>
          ) : (
            <Empty title="O índice começa com a primeira edição">
              Os assuntos aparecerão conforme as matérias forem publicadas.
            </Empty>
          )}
        </div>
      </section>
    </Shell>
  );
}
export function Privacy() {
  return (
    <Shell>
      <section className="section">
        <div className="container narrow prose">
          <div className="eyebrow">PESSOAS EM PRIMEIRO LUGAR</div>
          <h1>Privacidade e autorizações.</h1>
          <Notice>
            Esta versão local serve à validação do projeto. Os termos definitivos, o responsável
            pelo tratamento e o canal de contato serão configurados antes do atendimento real.
          </Notice>
          <h2>O que é público</h2>
          <p>
            As matérias e seus PDFs são gratuitos. Nome, perfil, fotografia e contatos são
            publicados conforme as autorizações aplicáveis. Um contato não é autorizado por
            consequência da autorização de outro.
          </p>
          <h2>O que fica com a equipe</h2>
          <p>
            O atendimento ocorre em um grupo privado por participação no Telegram. Originais, notas
            internas, restrições, validações e histórico editorial ficam separados do site público.
            Não há formulário de envio de arquivos neste site.
          </p>
          <h2>Aprovação e traduções</h2>
          <p>
            A matéria é escrita e aprovada no idioma preferido do participante. Suas versões em
            português, inglês e francês partem da fonte aprovada. O idioma do navegador escolhe a
            página e o PDF; inglês é o fallback quando não houver correspondência.
          </p>
          <h2>Pagamento e acompanhamento</h2>
          <p>
            O pagamento é combinado pelo WhatsApp e realizado fora do site. A equipe confere o
            recebimento. O cartão e o link individual são liberados após essa confirmação. Não
            recolhemos dados de cartão bancário.
          </p>
          <h2>Conservação e encerramento</h2>
          <p>
            Antes de encerrar o grupo, a equipe preserva as interações e os materiais, verifica a
            integridade e a recuperação e registra o procedimento. Prazos de retenção e canais para
            exercer direitos devem estar definidos na operação real.
          </p>
          <h2>Preferências técnicas</h2>
          <p>
            A seleção do idioma utiliza as preferências do navegador. Não há anúncios, rastreadores
            de terceiros ou exigência de cadastro para ler. O console da equipe utiliza sessão local
            separada.
          </p>
        </div>
      </section>
    </Shell>
  );
}
