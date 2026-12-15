import { z } from 'zod';
import type { Locale } from './model';

const fact = z.string().trim().max(400).default('');
const instagramUrl = z.url().refine((value) => {
  const url = new URL(value);
  return (
    url.protocol === 'https:' &&
    ['instagram.com', 'www.instagram.com'].includes(url.hostname) &&
    !url.username &&
    !url.password
  );
}, 'Use um endereço HTTPS do Instagram.');
export const instagramSchema = z.object({
  profileUrl: instagramUrl,
  sourceUrl: instagramUrl,
  identityConfirmed: z.literal(true, { error: 'Confirme que o perfil pertence a este contato.' }),
  observation: z.string().trim().min(5).max(400),
  detail: fact,
  curiosity: fact,
  project: fact,
  purpose: fact,
  quote: fact,
  milestone: fact,
  expertise: fact,
  initiative: fact,
  action: fact,
  headline: fact,
  restart: fact,
});
export type InstagramEvidence = z.infer<typeof instagramSchema>;
export const factLabels = {
  observation: 'Fato observado no Instagram',
  detail: 'Detalhe específico da publicação',
  curiosity: 'Ligação entre o detalhe e o convite especial',
  project: 'Nome do projeto ou trabalho',
  purpose: 'Finalidade declarada do projeto',
  quote: 'Frase exata publicada pela pessoa',
  milestone: 'Conquista recente publicada',
  expertise: 'Tema sobre o qual compartilha conhecimento',
  initiative: 'Nome da iniciativa comunitária',
  action: 'Ação realizada nessa iniciativa',
  headline: 'Sugestão de título para a matéria',
  restart: 'Recomeço relatado pela própria pessoa',
} as const;
export const variantIds = [
  'V01',
  'V02',
  'V03',
  'V04',
  'V05',
  'V06',
  'V07',
  'V08',
  'V09',
  'V10',
  'V11',
  'V12',
  'V13',
] as const;
export type VariantId = (typeof variantIds)[number];
export const variants: {
  id: VariantId;
  name: string;
  fields: (keyof typeof factLabels)[];
  manualOnly?: boolean;
}[] = [
  { id: 'V01', name: 'Publicação específica', fields: ['detail'] },
  { id: 'V02', name: 'Criação de um projeto', fields: ['project', 'purpose'] },
  { id: 'V03', name: 'Frase da própria pessoa', fields: ['quote'] },
  { id: 'V04', name: 'Conquista recente', fields: ['milestone'] },
  { id: 'V05', name: 'Conhecimento compartilhado', fields: ['expertise', 'detail'] },
  { id: 'V06', name: 'Trabalho com a comunidade', fields: ['initiative', 'action'] },
  { id: 'V07', name: 'Possível pauta', fields: ['headline'] },
  { id: 'V08', name: 'Matéria para apresentar o trabalho', fields: [] },
  { id: 'V09', name: 'Recomeço relatado', fields: ['restart'] },
  { id: 'V10', name: 'Curta e direta', fields: [] },
  { id: 'V11', name: 'A pessoa por trás do projeto', fields: ['project'], manualOnly: true },
  {
    id: 'V12',
    name: 'Fato específico e proposta editorial',
    fields: ['detail', 'headline'],
    manualOnly: true,
  },
  {
    id: 'V13',
    name: 'Curiosidade após confirmação do contato',
    fields: ['detail', 'curiosity'],
    manualOnly: true,
  },
];
export const outreachInputSchema = z
  .object({
    variant: z.enum(['auto', ...variantIds]).default('auto'),
    instagram: instagramSchema,
  })
  .superRefine((data, ctx) => {
    if (data.variant === 'auto') return;
    const selected = variants.find((variant) => variant.id === data.variant)!;
    for (const field of selected.fields) {
      if (!data.instagram[field])
        ctx.addIssue({
          code: 'custom',
          path: ['instagram', field],
          message: `Preencha: ${factLabels[field]}.`,
        });
    }
  });
export type OutreachProfile = z.infer<typeof outreachInputSchema>;
export function eligibleVariants(evidence: InstagramEvidence) {
  return variants.filter((variant) => variant.fields.every((field) => evidence[field]));
}
export function renderOutreach(
  name: string,
  locale: Locale,
  variant: VariantId,
  e: InstagramEvidence
) {
  if (variant === 'V13') {
    const closing = {
      pt: 'Criei esse convite especialmente para você:',
      en: 'I created this invitation especially for you:',
      fr: 'J’ai créé cette invitation spécialement pour vous :',
    };
    return [e.detail, e.curiosity, closing[locale]].join('\n\n');
  }
  if (variant === 'V12') {
    const topic = e.headline.replace(/[.!?]+$/, '');
    const specific = {
      pt: [
        `Oi, ${name}! ${e.detail}`,
        `Gostaria de preparar uma matéria com você sobre ${topic}, para a primeira edição digital da nossa revista.`,
        'Eu sou a Tessa Valcour, da OZQARA, e criei esse convite especialmente para você:',
      ],
      en: [
        `Hi, ${name}! ${e.detail}`,
        `I would like to prepare an article with you about ${topic}, for the first digital issue of our magazine.`,
        'I’m Tessa Valcour, from OZQARA, and I created this invitation especially for you:',
      ],
      fr: [
        `Bonjour ${name} ! ${e.detail}`,
        `J’aimerais préparer avec vous un article sur ${topic}, pour le premier numéro de notre revue numérique.`,
        'Je suis Tessa Valcour, d’OZQARA, et j’ai créé cette invitation spécialement pour vous :',
      ],
    };
    return specific[locale].join('\n\n');
  }
  if (variant === 'V11') {
    const personal = {
      pt: [
        `Oi, ${name}! Vi no seu Instagram que ${e.observation.replace(/[.!?]+$/, '')}.`,
        'Gostaria de apresentar aos leitores da nossa revista a pessoa incrível por trás desse projeto: como tudo começou e o caminho que você percorreu até aqui.',
        'Eu sou a Tessa Valcour, da OZQARA, e criei esse convite especialmente para você:',
      ],
      en: [
        `Hi, ${name}! I saw on your Instagram that ${e.observation.replace(/[.!?]+$/, '')}.`,
        'I would like to introduce our magazine’s readers to the remarkable person behind this project: how it all began and the path you have taken to get here.',
        'I’m Tessa Valcour, from OZQARA, and I created this invitation especially for you:',
      ],
      fr: [
        `Bonjour ${name} ! J’ai vu sur votre Instagram que ${e.observation.replace(/[.!?]+$/, '')}.`,
        'J’aimerais présenter aux lecteurs de notre revue la personne remarquable derrière ce projet : ses débuts et le chemin que vous avez parcouru jusqu’ici.',
        'Je suis Tessa Valcour, d’OZQARA, et j’ai créé cette invitation spécialement pour vous :',
      ],
    };
    return personal[locale].join('\n\n');
  }
  const i = variantIds.indexOf(variant);
  const copy = {
    pt: {
      hello: `Oi, ${name}! Vi no seu Instagram que ${e.observation.replace(/[.!?]+$/, '')}.`,
      sender: 'Sou a Tessa Valcour.',
      angles: [
        `Me chamou atenção este detalhe da sua publicação: ${e.detail}`,
        `A criação de ${e.project} para ${e.purpose} é o motivo deste contato.`,
        `Uma frase sua me chamou atenção: “${e.quote}”`,
        `Vi sua conquista recente: ${e.milestone}. Parabéns por esse momento!`,
        `Sua explicação sobre ${e.expertise} me chamou atenção, especialmente: ${e.detail}`,
        `Conheci a iniciativa ${e.initiative}, em que você ${e.action}.`,
        `Pensei numa possível pauta para apresentar sua trajetória: “${e.headline}”.`,
        'Queremos propor uma matéria sobre sua trajetória, com um endereço próprio que você também poderá compartilhar para apresentar seu trabalho.',
        `Você contou este recomeço: ${e.restart}. Gostaríamos de dar espaço a essa experiência numa matéria construída e aprovada com você.`,
        '',
      ],
      invitation:
        'Gostaríamos de apresentar essa parte da sua trajetória na primeira edição da nossa revista digital.',
      closing: 'Por isso, criei esse convite especialmente para você:',
    },
    en: {
      hello: `Hi, ${name}! I saw on your Instagram that ${e.observation.replace(/[.!?]+$/, '')}.`,
      sender: 'I’m Tessa Valcour.',
      angles: [
        `This detail in your post caught my attention: ${e.detail}`,
        `The creation of ${e.project} to ${e.purpose} is the reason for this message.`,
        `Something you wrote caught my attention: “${e.quote}”`,
        `I saw your recent achievement: ${e.milestone}. Congratulations on this milestone!`,
        `Your explanation about ${e.expertise} caught my attention, especially: ${e.detail}`,
        `I learned about ${e.initiative}, where you ${e.action}.`,
        `I thought of a possible angle for your story: “${e.headline}”.`,
        'We would like to propose an article about your journey, with its own address that you can also share to introduce your work.',
        `You shared this new beginning: ${e.restart}. We would like to feature that experience in an article developed and approved with you.`,
        '',
      ],
      invitation:
        'We would like to feature this part of your journey in the first issue of our digital magazine.',
      closing: 'That’s why I created this invitation especially for you:',
    },
    fr: {
      hello: `Bonjour ${name} ! J’ai vu sur votre Instagram que ${e.observation.replace(/[.!?]+$/, '')}.`,
      sender: 'Je suis Tessa Valcour.',
      angles: [
        `Ce détail de votre publication a retenu mon attention : ${e.detail}`,
        `La création de ${e.project} pour ${e.purpose} est la raison de ce message.`,
        `Une de vos phrases a retenu mon attention : « ${e.quote} »`,
        `J’ai vu votre récente réussite : ${e.milestone}. Félicitations pour cette étape !`,
        `Votre explication sur ${e.expertise} a retenu mon attention, notamment : ${e.detail}`,
        `J’ai découvert l’initiative ${e.initiative}, dans laquelle vous ${e.action}.`,
        `J’ai pensé à un sujet possible pour votre article : « ${e.headline} ».`,
        'Nous souhaitons proposer un article sur votre parcours, avec sa propre adresse que vous pourrez aussi partager pour présenter votre travail.',
        `Vous avez partagé ce nouveau départ : ${e.restart}. Nous souhaitons présenter cette expérience dans un article construit et approuvé avec vous.`,
        '',
      ],
      invitation:
        'Nous souhaitons présenter cette partie de votre parcours dans le premier numéro de notre revue numérique.',
      closing: 'C’est pourquoi j’ai créé cette invitation spécialement pour vous :',
    },
  }[locale];
  return [
    copy.hello,
    copy.sender,
    copy.angles[i],
    ...(['V08', 'V09'].includes(variant) ? [] : [copy.invitation]),
    copy.closing,
  ]
    .filter(Boolean)
    .join('\n\n');
}
export interface OutreachMessage {
  id: string;
  caseId: string;
  variant: VariantId;
  locale: Locale;
  instagram: InstagramEvidence;
  body: string;
  inviteUrl: string;
  previewUrl: string;
  message: string;
  active: boolean;
  createdAt: string;
  sentAt: string | null;
  clickedAt: string | null;
  progressedAt: string | null;
}
export interface OutreachMetric {
  variant: VariantId;
  name: string;
  prepared: number;
  sent: number;
  clicked: number;
  progressed: number;
  accepted: number;
  paid: number;
  ctr: number | null;
}
