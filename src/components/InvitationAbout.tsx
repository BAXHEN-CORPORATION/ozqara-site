import { ArrowRight, BookOpen } from 'lucide-react';
import type { Locale } from '@/domain/model';
import styles from './invitation.module.css';

const copy = {
  pt: {
    eyebrow: 'CONHEÇA A OZQARA',
    title: 'Uma revista para histórias que merecem continuar.',
    lead: 'A OZQARA é uma revista digital sobre pessoas, recomeços e conexões. Seu propósito é dar espaço a trajetórias que nem sempre encontram lugar para ser contadas e mantê-las acessíveis depois do lançamento.',
    purpose: 'Uma história pode aproximar pessoas.',
    purposeText:
      'Queremos que o leitor conheça a pessoa por trás de um projeto, de um trabalho ou de um novo começo. Ao reunir essas experiências, a revista cria oportunidades de identificação e de encontro entre quem conta e quem lê.',
    edition: 'O que estamos preparando nesta edição',
    editionText:
      'Uma edição digital com matérias construídas com os participantes. Cada pessoa compartilha os materiais e aprova o texto no seu idioma. A equipe prepara as versões de publicação em português, inglês e francês.',
    lasting: 'Para continuar sendo encontrada',
    lastingText:
      'Sua matéria terá um endereço próprio, acesso ao PDF e presença no catálogo pesquisável. Assim, novos leitores poderão encontrar sua história enquanto o site estiver no ar.',
    contribution:
      'A participação inclui o trabalho editorial e a publicação da matéria nesta edição. A seguir, você poderá conhecer a contribuição e decidir se deseja participar.',
    next: 'Conhecer a participação',
    back: 'Voltar à proposta',
  },
  en: {
    eyebrow: 'DISCOVER OZQARA',
    title: 'A magazine for stories that deserve to endure.',
    lead: 'OZQARA is a digital magazine about people, new beginnings and connections. Its purpose is to make room for stories that do not always find a place to be told, and keep them accessible after the issue launches.',
    purpose: 'A story can bring people together.',
    purposeText:
      'We want readers to meet the person behind a project, a profession or a new beginning. By bringing these experiences together, the magazine offers a way for storytellers and readers to discover what they share.',
    edition: 'What we are preparing for this issue',
    editionText:
      'A digital issue with articles developed with the participants. Each person shares their materials and approves the text in their preferred language. The team prepares publication versions in Portuguese, English and French.',
    lasting: 'A story people can keep finding',
    lastingText:
      'Your article will have its own address, a PDF and a place in the searchable catalogue. New readers can continue to find your story while the website is online.',
    contribution:
      'Participation includes the editorial work and publication of your article in this digital issue. Next, you can learn about the contribution and decide whether to take part.',
    next: 'Explore the invitation',
    back: 'Back to the proposal',
  },
  fr: {
    eyebrow: 'DÉCOUVRIR OZQARA',
    title: 'Une revue pour les histoires qui méritent de rester.',
    lead: 'OZQARA est une revue numérique consacrée aux personnes, aux nouveaux départs et aux rencontres. Elle souhaite faire une place aux parcours qui ne trouvent pas toujours où être racontés, et les garder accessibles après le lancement du numéro.',
    purpose: 'Une histoire peut rapprocher les personnes.',
    purposeText:
      'Nous souhaitons faire découvrir la personne derrière un projet, un métier ou un nouveau départ. En réunissant ces expériences, la revue permet aux personnes qui racontent et à celles qui lisent de découvrir ce qui les relie.',
    edition: 'Ce que nous préparons pour ce numéro',
    editionText:
      'Un numéro numérique avec des articles construits avec les participants. Chaque personne partage ses documents et approuve le texte dans sa langue préférée. L’équipe prépare les versions de publication en portugais, anglais et français.',
    lasting: 'Une histoire qui reste accessible',
    lastingText:
      'Votre article aura sa propre adresse, un PDF et une place dans le catalogue consultable. De nouveaux lecteurs pourront retrouver votre histoire tant que le site sera en ligne.',
    contribution:
      'La participation comprend le travail éditorial et la publication de votre article dans ce numéro numérique. Vous pourrez ensuite découvrir la contribution et décider de participer.',
    next: 'Découvrir la participation',
    back: 'Revenir à la proposition',
  },
};
export function InvitationAbout({
  locale,
  busy,
  onContinue,
  reviewing = false,
}: {
  locale: Locale;
  busy: boolean;
  onContinue: () => void;
  reviewing?: boolean;
}) {
  const c = copy[locale];
  return (
    <section className={`${styles.paper} ${styles.about}`}>
      <div className="eyebrow">
        <BookOpen size={16} />
        {c.eyebrow}
      </div>
      <h1>{c.title}</h1>
      <p>{c.lead}</p>
      <div className={styles.aboutSection}>
        <h2>{c.purpose}</h2>
        <p>{c.purposeText}</p>
      </div>
      <div className={styles.aboutSection}>
        <h2>{c.edition}</h2>
        <p>{c.editionText}</p>
      </div>
      <div className={styles.aboutSection}>
        <h2>{c.lasting}</h2>
        <p>{c.lastingText}</p>
      </div>
      <p className={styles.aboutContribution}>{c.contribution}</p>
      <button className="button" disabled={busy} onClick={onContinue}>
        {reviewing ? c.back : c.next}
        <ArrowRight size={17} />
      </button>
    </section>
  );
}
