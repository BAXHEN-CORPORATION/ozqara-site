import { type PublicArticle } from '../src/domain/model';
import { preferredSiteLocale, languageUrl } from '../src/lib/site-language';
import { Store } from './store';

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]!
  );
export function publicFallback(store: Store, url: URL, acceptLanguage: string): string {
  const locale = preferredSiteLocale(
    url.searchParams.get('lang'),
    acceptLanguage.split(',').map((value) => value.split(';')[0]?.trim() ?? '')
  );
  const c = {
    pt: {
      title: 'Histórias da OZQARA',
      read: 'Ler em PDF',
      waiting:
        'Uma história está sendo preparada. No lançamento, ela estará disponível neste mesmo endereço.',
      empty: 'Primeira edição em preparação.',
      topics: 'Explorar por assunto',
      visit: 'Conhecer a história',
      next: 'Ative JavaScript para usar este atendimento interativo. Você também pode falar com a equipe.',
      profile: 'Perfil indisponível.',
    },
    en: {
      title: 'OZQARA stories',
      read: 'Read the PDF',
      waiting:
        'A story is taking shape. When the issue launches, it will be available at this same address.',
      empty: 'The first issue is in preparation.',
      topics: 'Explore by topic',
      visit: 'Discover the story',
      next: 'Enable JavaScript to use this interactive service, or contact the team.',
      profile: 'Profile unavailable.',
    },
    fr: {
      title: 'Les histoires OZQARA',
      read: 'Lire le PDF',
      waiting:
        'Une histoire prend forme. Lors du lancement, elle sera disponible à cette même adresse.',
      empty: 'Le premier numéro est en préparation.',
      topics: 'Explorer les thèmes',
      visit: 'Découvrir l’histoire',
      next: 'Activez JavaScript pour utiliser cet accompagnement interactif, ou contactez l’équipe.',
      profile: 'Profil indisponible.',
    },
  }[locale];
  const articles = store.published();
  const card = (article: PublicArticle) => {
    const text = article.versions[locale] ?? article.versions.en!;
    return `<article class="story-card"><h2>${escape(text.title)}</h2><p>${escape(article.name)}</p><p>${escape(text.summary)}</p><a href="/edicoes/edicao-01/${article.id}/?lang=${locale}">${c.visit}</a><a href="/api/stories/${article.id}/pdf?lang=${locale}" target="_blank" rel="noopener">${c.read}</a></article>`;
  };
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts[0] === 'tessa-valcour') return '<noscript id="public-reading"></noscript>';
  let content = '';
  if (['convite', 'revisao', 'operacao', 'validacao'].includes(parts[0] ?? ''))
    content = `<p>${c.next}</p>`;
  else if ((parts[0] === 'edicoes' && parts.length === 3) || parts[0] === 'materia') {
    const id = url.searchParams.get('id') ?? parts.at(-1) ?? '';
    const article = articles.find((value) => value.id === id);
    if (article) content = card(article);
    else content = `<p>${c.waiting}</p>`;
  } else if (parts[0] === 'pessoas' || parts[0] === 'pessoa') {
    const id = url.searchParams.get('id') ?? parts.at(-1) ?? '';
    const article = articles.find((value) => value.id === id && value.profileAllowed);
    content = article
      ? card(article) +
        (article.contact
          ? `<p><a href="${escape(article.contact)}" rel="noopener noreferrer">${escape(article.contact)}</a></p>`
          : '')
      : `<p>${c.profile}</p>`;
  } else if (parts[0] === 'assuntos' && parts[1]) {
    content =
      articles
        .filter((article) => article.subjects.includes(decodeURIComponent(parts[1]!)))
        .map(card)
        .join('') || `<p>${c.empty}</p>`;
  } else if (parts[0] === 'assuntos') {
    content =
      `<ul>${[...new Set(articles.flatMap((article) => article.subjects))].map((topic) => `<li><a href="${escape(languageUrl(`/assuntos/${encodeURIComponent(topic)}/`, locale))}">${escape(topic)}</a></li>`).join('')}</ul>` ||
      `<p>${c.empty}</p>`;
  } else content = articles.map(card).join('') || `<p>${c.empty}</p>`;
  return `<noscript id="public-reading"><style>.loading{display:none}</style><section class="container" style="padding-block:56px" lang="${locale}"><h2>${c.title}</h2>${content}<p><a href="/assuntos/?lang=${locale}">${c.topics}</a></p></section></noscript>`;
}
