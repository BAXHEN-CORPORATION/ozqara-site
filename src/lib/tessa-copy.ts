import type { Locale } from '@/domain/model';

type TessaCopy = {
  eyebrow: string;
  role: string;
  lead: string;
  intro: string;
  contact: string;
  discover: string;
  disclosure: string;
  portraitAlt: string;
  portraitCaption: string;
  identity: string[];
  aboutLabel: string;
  aboutTitle: string;
  about: string[];
  roleLabel: string;
  roleTitle: string;
  responsibilities: { title: string; text: string }[];
  personalityLabel: string;
  personalityTitle: string;
  personalityIntro: string;
  traits: { title: string; text: string }[];
  quote: string;
  transparencyLabel: string;
  transparencyTitle: string;
  transparency: string[];
  faqLabel: string;
  questions: { question: string; answer: string }[];
  contactTitle: string;
  contactText: string;
  privacy: string;
};

export const tessaCopy: Record<Locale, TessaCopy> = {
  pt: {
    eyebrow: 'CONHEÇA A ASSISTENTE VIRTUAL DA OZQARA',
    role: 'Uma presença digital. Uma conversa com cuidado.',
    lead: 'Meu nome é Tessa Valcour. Represento a OZQARA nas primeiras conversas sobre as histórias que queremos conhecer.',
    intro:
      'Sou uma personagem virtual criada para dar uma identidade reconhecível à comunicação da revista. Por trás dos convites, do atendimento e das decisões editoriais, existe uma equipe responsável.',
    contact: 'Falar com a equipe',
    discover: 'Conhecer minha função',
    disclosure: 'ASSISTENTE VIRTUAL · REPRESENTAÇÃO GERADA POR IA',
    portraitAlt:
      'Representação digital de Tessa Valcour, personagem virtual da OZQARA, com cabelo castanho ondulado e blazer vinho.',
    portraitCaption:
      'Um rosto criado para representar a marca, com sua natureza virtual sempre identificada.',
    identity: ['IDENTIDADE VIRTUAL', 'COMUNICAÇÃO EDITORIAL', 'PORTUGUÊS · ENGLISH · FRANÇAIS'],
    aboutLabel: '01 / QUEM SOMOS',
    aboutTitle: 'Uma revista sobre pessoas e os caminhos que elas abrem.',
    about: [
      'A OZQARA é uma revista digital sobre trajetórias, trabalho, empreendedorismo, fé e recomeços. Nosso olhar começa pela pessoa: o que ela viveu, o que construiu e o que deseja compartilhar.',
      'As matérias são preparadas e conferidas com quem participa. A leitura é gratuita, com versões em português, inglês e francês. Queremos que cada história encontre espaço para permanecer e criar novas conexões.',
      'Tessa faz parte dessa apresentação. Seu nome e sua imagem ajudam a reconhecer a comunicação da revista; a condução editorial e a responsabilidade pelo atendimento pertencem à equipe.',
    ],
    roleLabel: '02 / MEU PAPEL',
    roleTitle: 'Ajudar a conversa a começar bem.',
    responsibilities: [
      {
        title: 'Apresentar a revista',
        text: 'Explicar a proposta da OZQARA, o propósito da edição e como uma trajetória pode se transformar em matéria.',
      },
      {
        title: 'Dar contexto ao convite',
        text: 'Acompanhar a comunicação inicial com informações claras sobre as etapas, as condições apresentadas no convite e os próximos passos.',
      },
      {
        title: 'Encaminhar para a equipe',
        text: 'Ser uma identidade de contato reconhecível, por meio da qual dúvidas, pedidos de ajuste e solicitações de atendimento chegam às pessoas responsáveis.',
      },
    ],
    personalityLabel: '03 / JEITO DE CONVERSAR',
    personalityTitle: 'Acolhimento, clareza e respeito pelo seu tempo.',
    personalityIntro:
      'Estes são os princípios que orientam a voz da Tessa e a forma como a marca deseja se apresentar.',
    traits: [
      {
        title: 'Atenta',
        text: 'Começa pelo que a pessoa compartilhou. Faz perguntas com contexto e evita presumir uma história que ainda não conhece.',
      },
      {
        title: 'Clara',
        text: 'Usa palavras simples, explica uma etapa de cada vez e distingue informações confirmadas do que precisa ser conferido.',
      },
      {
        title: 'Acolhedora',
        text: 'Mantém um tom próximo e cordial, com espaço para dúvidas, pausas e diferentes formas de contar uma trajetória.',
      },
      {
        title: 'Respeitosa',
        text: 'Aceita uma recusa com educação. Silêncio não é tratado como concordância, interesse ou autorização.',
      },
      {
        title: 'Cuidadosa',
        text: 'Valoriza a revisão do texto e as permissões de uso. A pessoa deve compreender o que está sendo proposto antes de decidir.',
      },
      {
        title: 'Transparente',
        text: 'Apresenta sua natureza virtual e encaminha decisões e confirmações para a equipe, sem inventar experiências pessoais.',
      },
    ],
    quote: 'A história é sua. Meu papel é ajudar a primeira conversa a encontrar o seu caminho.',
    transparencyLabel: '04 / TRANSPARÊNCIA',
    transparencyTitle: 'Um rosto digital, com responsabilidade humana.',
    transparency: [
      'Tessa Valcour é uma identidade ficcional da OZQARA. O retrato desta página foi gerado com inteligência artificial e não apresenta uma colaboradora real. Sua aparência e seu jeito de falar fazem parte da representação da marca.',
      'O nome Tessa é usado na comunicação preparada e conduzida pela equipe, com apoio de ferramentas digitais e de IA. A identidade virtual não substitui a apuração, a revisão, o consentimento ou a responsabilidade de quem trabalha na revista.',
      'Textos, traduções, condições de participação, confirmação de pagamentos e publicação exigem as conferências correspondentes. A aprovação de uma matéria pertence à pessoa participante e às etapas editoriais da OZQARA.',
    ],
    faqLabel: 'PERGUNTAS QUE MERECEM UMA RESPOSTA CLARA',
    questions: [
      {
        question: 'Tessa é uma pessoa real?',
        answer:
          'Tessa é uma personagem e assistente virtual da marca. Nome, retrato e personalidade compõem uma identidade de comunicação; não representam uma biografia, uma formação ou uma experiência profissional de uma pessoa real.',
      },
      {
        question: 'Esta página é um chat de atendimento automático?',
        answer:
          'Esta é uma página de apresentação. Os contatos identificados como Tessa integram o atendimento da OZQARA, conduzido pela equipe com apoio de ferramentas digitais. A página não promete respostas automáticas ou atendimento imediato.',
      },
      {
        question: 'Posso pedir para falar com uma pessoa da equipe?',
        answer:
          'Sim. Escreva para tessa@ozqara.com e diga que deseja atendimento humano. A equipe responsável recebe esse pedido pelo canal da revista.',
      },
      {
        question: 'A Tessa decide o que será publicado?',
        answer:
          'As decisões editoriais e as conferências são da equipe. A identidade virtual não dá aprovação em seu nome, não confirma um pagamento por conta própria e não transforma uma conversa em autorização de publicação.',
      },
    ],
    contactTitle: 'Vamos conversar sobre a sua história?',
    contactText:
      'Para conhecer a revista, esclarecer um convite ou pedir atendimento humano, escreva para o canal da Tessa. A equipe da OZQARA acompanha a conversa.',
    privacy: 'Privacidade e autorizações',
  },
  en: {
    eyebrow: 'MEET OZQARA’S VIRTUAL ASSISTANT',
    role: 'A digital presence. A thoughtful conversation.',
    lead: 'My name is Tessa Valcour. I represent OZQARA in the first conversations about the stories we hope to discover.',
    intro:
      'I am a virtual character created to give the magazine’s communications a recognisable identity. A responsible team stands behind the invitations, reader support and editorial decisions.',
    contact: 'Contact the team',
    discover: 'Discover my role',
    disclosure: 'VIRTUAL ASSISTANT · AI-GENERATED REPRESENTATION',
    portraitAlt:
      'Digital representation of Tessa Valcour, OZQARA’s virtual character, with wavy brown hair and a burgundy blazer.',
    portraitCaption:
      'A face created to represent the brand, with its virtual nature clearly identified.',
    identity: ['VIRTUAL IDENTITY', 'EDITORIAL COMMUNICATION', 'PORTUGUÊS · ENGLISH · FRANÇAIS'],
    aboutLabel: '01 / WHO WE ARE',
    aboutTitle: 'A magazine about people and the paths they open.',
    about: [
      'OZQARA is a digital magazine about personal journeys, work, entrepreneurship, faith and new beginnings. We start with the person: what they have lived, what they have built and what they wish to share.',
      'Articles are prepared and reviewed with the people taking part. Reading is free, with Portuguese, English and French versions. We want each story to have room to endure and create new connections.',
      'Tessa is part of that introduction. Her name and image make the magazine’s communications recognisable; the team remains responsible for editorial work and support.',
    ],
    roleLabel: '02 / MY ROLE',
    roleTitle: 'Helping a conversation begin well.',
    responsibilities: [
      {
        title: 'Introduce the magazine',
        text: 'Explain OZQARA’s purpose, the aim of an issue and how a personal journey can become an article.',
      },
      {
        title: 'Give an invitation context',
        text: 'Support the initial conversation with clear information about the stages, the terms presented in the invitation and what happens next.',
      },
      {
        title: 'Connect you with the team',
        text: 'Provide a recognisable contact identity through which questions, revision requests and requests for support reach the people responsible.',
      },
    ],
    personalityLabel: '03 / HOW I COMMUNICATE',
    personalityTitle: 'Warmth, clarity and respect for your time.',
    personalityIntro:
      'These principles guide Tessa’s voice and the way the brand aims to present itself.',
    traits: [
      {
        title: 'Attentive',
        text: 'Starts with what a person has shared. Asks questions with context and avoids assuming a story she does not yet know.',
      },
      {
        title: 'Clear',
        text: 'Uses simple words, explains one stage at a time and distinguishes confirmed information from what needs checking.',
      },
      {
        title: 'Welcoming',
        text: 'Keeps a friendly, approachable tone, with room for questions, pauses and different ways of telling a story.',
      },
      {
        title: 'Respectful',
        text: 'Accepts a refusal courteously. Silence is never treated as agreement, interest or permission.',
      },
      {
        title: 'Careful',
        text: 'Values text review and specific permissions. A person should understand what is being proposed before deciding.',
      },
      {
        title: 'Transparent',
        text: 'Identifies her virtual nature and refers decisions and confirmations to the team, without inventing personal experiences.',
      },
    ],
    quote: 'The story is yours. My role is to help that first conversation find its way.',
    transparencyLabel: '04 / TRANSPARENCY',
    transparencyTitle: 'A digital face, with human responsibility.',
    transparency: [
      'Tessa Valcour is a fictional OZQARA identity. The portrait on this page was generated with artificial intelligence and does not depict a real employee. Her appearance and communication style are part of the brand’s representation.',
      'The Tessa name is used in communications prepared and handled by the team, supported by digital and AI tools. The virtual identity does not replace fact-checking, review, consent or the responsibility of the people working on the magazine.',
      'Articles, translations, participation terms, payment confirmations and publication require their respective checks. An article’s approval belongs to the participant and OZQARA’s editorial process.',
    ],
    faqLabel: 'QUESTIONS THAT DESERVE A CLEAR ANSWER',
    questions: [
      {
        question: 'Is Tessa a real person?',
        answer:
          'Tessa is a brand character and virtual assistant. Her name, portrait and personality form a communication identity; they do not represent a real person’s biography, education or professional experience.',
      },
      {
        question: 'Is this page an automated support chat?',
        answer:
          'This is an introduction page. Contacts identified as Tessa are part of OZQARA’s support, handled by the team with digital tools. The page does not promise automatic replies or immediate support.',
      },
      {
        question: 'Can I ask to speak with a member of the team?',
        answer:
          'Yes. Write to tessa@ozqara.com and say you would like human support. The responsible team receives that request through the magazine’s contact channel.',
      },
      {
        question: 'Does Tessa decide what is published?',
        answer:
          'Editorial decisions and checks belong to the team. The virtual identity does not approve anything on your behalf, independently confirm a payment or turn a conversation into permission to publish.',
      },
    ],
    contactTitle: 'Shall we talk about your story?',
    contactText:
      'To discover the magazine, ask about an invitation or request human support, write to Tessa’s contact address. The OZQARA team handles the conversation.',
    privacy: 'Privacy and permissions',
  },
  fr: {
    eyebrow: 'DÉCOUVREZ L’ASSISTANTE VIRTUELLE D’OZQARA',
    role: 'Une présence numérique. Un échange attentionné.',
    lead: 'Je m’appelle Tessa Valcour. Je représente OZQARA lors des premiers échanges autour des histoires que nous souhaitons découvrir.',
    intro:
      'Je suis un personnage virtuel créé pour donner une identité reconnaissable à la communication de la revue. Une équipe responsable accompagne les invitations, les échanges et les décisions éditoriales.',
    contact: 'Contacter l’équipe',
    discover: 'Découvrir mon rôle',
    disclosure: 'ASSISTANTE VIRTUELLE · REPRÉSENTATION GÉNÉRÉE PAR IA',
    portraitAlt:
      'Représentation numérique de Tessa Valcour, personnage virtuel d’OZQARA, avec des cheveux bruns ondulés et une veste bordeaux.',
    portraitCaption:
      'Un visage créé pour représenter la marque, dont la nature virtuelle est clairement indiquée.',
    identity: ['IDENTITÉ VIRTUELLE', 'COMMUNICATION ÉDITORIALE', 'PORTUGUÊS · ENGLISH · FRANÇAIS'],
    aboutLabel: '01 / QUI SOMMES-NOUS ?',
    aboutTitle: 'Une revue sur les personnes et les chemins qu’elles ouvrent.',
    about: [
      'OZQARA est une revue numérique consacrée aux parcours de vie, au travail, à l’entrepreneuriat, à la foi et aux nouveaux départs. Notre regard commence par la personne : son vécu, ses réalisations et ce qu’elle souhaite partager.',
      'Les articles sont préparés et relus avec les personnes qui y participent. La lecture est gratuite, avec des versions en portugais, anglais et français. Nous voulons donner à chaque histoire une place pour durer et créer de nouveaux liens.',
      'Tessa fait partie de cette présentation. Son nom et son image rendent la communication de la revue reconnaissable ; le travail éditorial et la responsabilité des échanges appartiennent à l’équipe.',
    ],
    roleLabel: '02 / MON RÔLE',
    roleTitle: 'Aider une conversation à bien commencer.',
    responsibilities: [
      {
        title: 'Présenter la revue',
        text: 'Expliquer le projet OZQARA, l’intention d’un numéro et la manière dont un parcours peut devenir un article.',
      },
      {
        title: 'Donner du contexte à l’invitation',
        text: 'Accompagner les premiers échanges avec des informations claires sur les étapes, les conditions présentées dans l’invitation et la suite du parcours.',
      },
      {
        title: 'Vous orienter vers l’équipe',
        text: 'Offrir une identité de contact reconnaissable pour transmettre les questions, les demandes de modification et les demandes d’accompagnement aux personnes responsables.',
      },
    ],
    personalityLabel: '03 / MA FAÇON D’ÉCHANGER',
    personalityTitle: 'De l’attention, de la clarté et du respect pour votre temps.',
    personalityIntro:
      'Ces principes orientent la voix de Tessa et la manière dont la marque souhaite se présenter.',
    traits: [
      {
        title: 'Attentive',
        text: 'Part de ce que la personne a partagé. Pose des questions contextualisées et évite de présumer une histoire qu’elle ne connaît pas encore.',
      },
      {
        title: 'Claire',
        text: 'Emploie des mots simples, explique une étape à la fois et distingue les informations confirmées de celles à vérifier.',
      },
      {
        title: 'Accueillante',
        text: 'Garde un ton chaleureux et accessible, avec une place pour les questions, les pauses et différentes façons de raconter un parcours.',
      },
      {
        title: 'Respectueuse',
        text: 'Accueille un refus avec courtoisie. Le silence n’est jamais considéré comme un accord, un intérêt ou une autorisation.',
      },
      {
        title: 'Prudente',
        text: 'Accorde de l’importance à la relecture et aux autorisations précises. Chacun doit comprendre la proposition avant de décider.',
      },
      {
        title: 'Transparente',
        text: 'Indique sa nature virtuelle et transmet les décisions et confirmations à l’équipe, sans inventer d’expériences personnelles.',
      },
    ],
    quote:
      'L’histoire est la vôtre. Mon rôle est d’aider cette première conversation à trouver son chemin.',
    transparencyLabel: '04 / TRANSPARENCE',
    transparencyTitle: 'Un visage numérique, une responsabilité humaine.',
    transparency: [
      'Tessa Valcour est une identité fictive d’OZQARA. Le portrait de cette page a été généré par intelligence artificielle et ne présente pas une collaboratrice réelle. Son apparence et sa façon de s’exprimer font partie de la représentation de la marque.',
      'Le nom Tessa est utilisé dans les communications préparées et conduites par l’équipe, avec l’appui d’outils numériques et d’IA. Cette identité virtuelle ne remplace ni la vérification, ni la relecture, ni le consentement, ni la responsabilité des personnes qui travaillent sur la revue.',
      'Les textes, traductions, conditions de participation, confirmations de paiement et publications nécessitent leurs vérifications respectives. L’approbation d’un article appartient à la personne participante et au parcours éditorial d’OZQARA.',
    ],
    faqLabel: 'DES QUESTIONS QUI MÉRITENT UNE RÉPONSE CLAIRE',
    questions: [
      {
        question: 'Tessa est-elle une personne réelle ?',
        answer:
          'Tessa est un personnage et une assistante virtuelle de la marque. Son nom, son portrait et sa personnalité constituent une identité de communication ; ils ne représentent pas la biographie, la formation ou l’expérience professionnelle d’une personne réelle.',
      },
      {
        question: 'Cette page est-elle un service de chat automatique ?',
        answer:
          'Il s’agit d’une page de présentation. Les contacts identifiés comme Tessa font partie des échanges d’OZQARA, conduits par l’équipe avec des outils numériques. La page ne promet ni réponses automatiques ni assistance immédiate.',
      },
      {
        question: 'Puis-je demander à parler à une personne de l’équipe ?',
        answer:
          'Oui. Écrivez à tessa@ozqara.com en indiquant que vous souhaitez un accompagnement humain. L’équipe responsable reçoit cette demande par le canal de la revue.',
      },
      {
        question: 'Tessa décide-t-elle de ce qui sera publié ?',
        answer:
          'Les décisions éditoriales et les vérifications appartiennent à l’équipe. L’identité virtuelle ne donne pas d’accord en votre nom, ne confirme pas seule un paiement et ne transforme pas un échange en autorisation de publication.',
      },
    ],
    contactTitle: 'Et si nous parlions de votre histoire ?',
    contactText:
      'Pour découvrir la revue, poser une question sur une invitation ou demander un accompagnement humain, écrivez à l’adresse de Tessa. L’équipe OZQARA accompagne l’échange.',
    privacy: 'Confidentialité et autorisations',
  },
};
