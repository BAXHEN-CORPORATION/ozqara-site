'use client';
import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Download,
  Heart,
  MessageCircle,
  Sparkles,
  Clock3,
  BookOpen,
} from 'lucide-react';
import { Shell, Notice, Loading, Mark, Empty } from './Shell';
import { api, useQuery, useResource, storyUrl } from '@/lib/api';
import type { InvitationView, Locale, ReviewView } from '@/domain/model';
import styles from './invitation.module.css';
import { InvitationAbout } from './InvitationAbout';

const words = {
  pt: {
    sealed: 'UMA CARTA PARA VOCÊ',
    personal: 'Nem toda história cabe numa apresentação.',
    reserved: 'Esta foi escrita especialmente para você,',
    open: 'Abrir meu convite',
    letter: 'Sua história merece continuar.',
    dear: 'Olá,',
    text: 'Há muito mais em você do que um nome, uma profissão ou um lugar de origem. Queremos construir uma matéria que apresente sua trajetória com cuidado — e que continue sendo encontrada depois do lançamento.',
    next: 'Conhecer a revista',
    edition: 'UM CONVITE PARA A EDIÇÃO DIGITAL',
    offer: 'Vamos dar espaço à sua história?',
    contribution: 'Contribuição para a participação',
    single: 'Pagamento único · EUR',
    included: 'O que vamos construir juntos',
    items: [
      'Uma matéria preparada e aprovada com você',
      'Publicação em português, inglês e francês',
      'Fotografias autorizadas, com créditos',
      'Presença no catálogo pesquisável da OZQARA',
      'Link próprio e cartão de presença com QR',
    ],
    accept: 'Quero participar',
    decline: 'Não consigo participar por esse valor',
    supported:
      'Sua história continua sendo importante para nós. Preparamos esta condição para tornar sua participação possível.',
    cover: 'Também tenho interesse em aparecer na capa',
    coverNote:
      'A capa depende de avaliação editorial e de uma proposta adicional. Manifestar interesse não garante presença na capa.',
    accepted: 'O próximo passo é uma conversa.',
    acceptedText:
      'Sua condição está registrada. Combine o pagamento por transferência bancária ou Pix com a equipe da OZQARA. Assim que o recebimento for confirmado, seu cartão e seu link estarão aqui.',
    whatsapp: 'Conversar pelo WhatsApp',
    copy: 'Copiar mensagem para a equipe',
    noWhatsapp:
      'O canal da equipe será configurado antes do envio de convites reais. Neste ensaio, você pode copiar a mensagem.',
    paid: 'Sua presença está confirmada.',
    paidText:
      'Este é o começo de uma história que vai permanecer. Guarde seu link: ele acompanha a matéria até o lançamento e continua o mesmo depois.',
    card: 'Baixar cartão de presença',
    story: 'Meu link da matéria',
    group: 'Entrar no grupo privado',
    groupWait:
      'A equipe está preparando seu grupo privado no Telegram. Você receberá o acesso para entregar os materiais e acompanhar os ajustes.',
    end: 'Obrigada por abrir este convite.',
    endText:
      'Respeitamos o seu momento. Quem sabe nossas histórias se encontrem em uma próxima edição.',
    home: 'Conhecer a OZQARA',
    pending: 'AGUARDANDO CONFIRMAÇÃO DO PAGAMENTO',
    confirmed: 'UM LUGAR PARA SUA VOZ',
    priceLabel: 'Condição aceita',
    copyDone: 'Mensagem copiada.',
    sourceReview: 'SUA MATÉRIA, COM A SUA VOZ',
    reviewTitle: 'Vamos conferir sua história?',
    reviewIntro:
      'Leia esta versão no seu idioma. Você pode aprová-la ou pedir ajustes. Depois da aprovação, a equipe prepara as traduções para os três idiomas de publicação.',
    revision: 'Versão',
    approved: 'Esta versão foi aprovada. Obrigada pela conferência.',
    approve: 'Aprovo esta versão da matéria',
    changes: 'Quero solicitar ajustes',
    changesLabel: 'O que precisamos ajustar?',
    send: 'Enviar solicitação',
    sent: 'Sua solicitação foi registrada para a equipe.',
    consent: 'Li o texto e confirmo a aprovação desta versão.',
    caption: 'Legenda / créditos',
    reviewLoad: 'Abra o link de revisão enviado pela equipe.',
  },
  en: {
    sealed: 'A LETTER FOR YOU',
    personal: 'Some stories deserve more than an introduction.',
    reserved: 'Written especially for',
    open: 'Open my invitation',
    letter: 'Your story deserves to endure.',
    dear: 'Hello,',
    text: 'You are more than a name, a profession or a place of origin. We would like to create an article that tells your story with care — one that people can continue to find after the issue launches.',
    next: 'Discover OZQARA',
    edition: 'AN INVITATION TO THE DIGITAL ISSUE',
    offer: 'Let’s make room for your story.',
    contribution: 'Contribution for your participation',
    single: 'One-time payment · EUR',
    included: 'What we will create together',
    items: [
      'An article prepared and approved with you',
      'Publication in Portuguese, English and French',
      'Authorized photographs with proper credits',
      'A place in the searchable OZQARA catalogue',
      'Your own story link and a presence card with QR',
    ],
    accept: 'I would like to participate',
    decline: 'I cannot participate at this amount',
    supported:
      'Your story still matters to us. We have prepared this condition to make your participation possible.',
    cover: 'I am also interested in the cover',
    coverNote:
      'The cover is subject to editorial assessment and a separate proposal. Expressing interest does not guarantee a cover appearance.',
    accepted: 'The next step is a conversation.',
    acceptedText:
      'Your accepted condition is recorded. Arrange payment by bank transfer or Pix with the OZQARA team. Once receipt is confirmed, your card and link will be available here.',
    whatsapp: 'Talk on WhatsApp',
    copy: 'Copy the message for the team',
    noWhatsapp:
      'The team’s channel will be configured before real invitations are sent. In this trial, you can copy the message.',
    paid: 'Your participation is confirmed.',
    paidText:
      'This is the beginning of a story that will endure. Keep your link: it stays the same before and after publication.',
    card: 'Download presence card',
    story: 'My story link',
    group: 'Join the private group',
    groupWait:
      'The team is preparing your private Telegram group. You will receive access to submit your materials and follow the editorial work.',
    end: 'Thank you for opening this invitation.',
    endText: 'We respect your timing. Perhaps our stories will meet in a future issue.',
    home: 'Discover OZQARA',
    pending: 'AWAITING PAYMENT CONFIRMATION',
    confirmed: 'A PLACE FOR YOUR VOICE',
    priceLabel: 'Accepted contribution',
    copyDone: 'Message copied.',
    sourceReview: 'YOUR STORY, IN YOUR VOICE',
    reviewTitle: 'Shall we review your story?',
    reviewIntro:
      'Read this version in your preferred language. You can approve it or ask for changes. After approval, the team prepares the publication versions in all three languages.',
    revision: 'Version',
    approved: 'This version has been approved. Thank you for reviewing it.',
    approve: 'I approve this version of the article',
    changes: 'I would like to request changes',
    changesLabel: 'What should we change?',
    send: 'Send request',
    sent: 'Your request has been recorded for the team.',
    consent: 'I have read the text and approve this version.',
    caption: 'Caption / credits',
    reviewLoad: 'Open the review link sent by the team.',
  },
  fr: {
    sealed: 'UNE LETTRE POUR VOUS',
    personal: 'Certaines histoires méritent plus qu’une présentation.',
    reserved: 'Écrite spécialement pour',
    open: 'Ouvrir mon invitation',
    letter: 'Votre histoire mérite de rester.',
    dear: 'Bonjour,',
    text: 'Vous êtes bien plus qu’un nom, un métier ou un lieu d’origine. Nous souhaitons préparer un article qui raconte votre parcours avec attention — et qui restera accessible après le lancement du numéro.',
    next: 'Découvrir OZQARA',
    edition: 'UNE INVITATION AU NUMÉRO NUMÉRIQUE',
    offer: 'Faisons une place à votre histoire.',
    contribution: 'Contribution à la participation',
    single: 'Paiement unique · EUR',
    included: 'Ce que nous allons créer ensemble',
    items: [
      'Un article préparé et approuvé avec vous',
      'Une publication en portugais, anglais et français',
      'Des photographies autorisées et créditées',
      'Une présence dans le catalogue OZQARA',
      'Votre lien personnel et une carte avec QR',
    ],
    accept: 'Je souhaite participer',
    decline: 'Je ne peux pas participer à ce montant',
    supported:
      'Votre histoire reste importante pour nous. Nous avons préparé cette condition pour rendre votre participation possible.',
    cover: 'La couverture m’intéresse également',
    coverNote:
      'La couverture dépend d’une évaluation éditoriale et d’une proposition distincte. Manifester un intérêt ne garantit pas d’y apparaître.',
    accepted: 'La prochaine étape est une conversation.',
    acceptedText:
      'Votre condition est enregistrée. Convenez du paiement par virement bancaire ou Pix avec l’équipe OZQARA. Après confirmation de réception, votre carte et votre lien seront disponibles ici.',
    whatsapp: 'Parler sur WhatsApp',
    copy: 'Copier le message pour l’équipe',
    noWhatsapp:
      'Le canal de l’équipe sera configuré avant tout envoi réel. Pour cet essai, vous pouvez copier le message.',
    paid: 'Votre présence est confirmée.',
    paidText:
      'C’est le début d’une histoire qui restera. Conservez votre lien : il reste identique avant et après la publication.',
    card: 'Télécharger la carte de présence',
    story: 'Le lien de mon article',
    group: 'Rejoindre le groupe privé',
    groupWait:
      'L’équipe prépare votre groupe privé sur Telegram. Vous recevrez l’accès pour transmettre les éléments et suivre les ajustements.',
    end: 'Merci d’avoir ouvert cette invitation.',
    endText:
      'Nous respectons votre situation. Nos histoires se rencontreront peut-être dans un prochain numéro.',
    home: 'Découvrir OZQARA',
    pending: 'EN ATTENTE DE CONFIRMATION DU PAIEMENT',
    confirmed: 'UNE PLACE POUR VOTRE VOIX',
    priceLabel: 'Contribution acceptée',
    copyDone: 'Message copié.',
    sourceReview: 'VOTRE HISTOIRE, VOTRE VOIX',
    reviewTitle: 'Relisons votre histoire ensemble.',
    reviewIntro:
      'Lisez cette version dans votre langue préférée. Vous pouvez l’approuver ou demander des ajustements. Après approbation, l’équipe prépare les versions dans les trois langues de publication.',
    revision: 'Version',
    approved: 'Cette version a été approuvée. Merci pour votre relecture.',
    approve: 'J’approuve cette version de l’article',
    changes: 'Je souhaite demander des ajustements',
    changesLabel: 'Que devons-nous ajuster ?',
    send: 'Envoyer la demande',
    sent: 'Votre demande a été enregistrée pour l’équipe.',
    consent: 'J’ai lu le texte et j’approuve cette version.',
    caption: 'Légende / crédits',
    reviewLoad: 'Ouvrez le lien de relecture envoyé par l’équipe.',
  },
};

export function Invitation() {
  const raw = useQuery('c');
  const preview = useQuery('preview');
  const {
    data: liveItem,
    setData: setLiveData,
    error,
  } = useResource<InvitationView>(raw ? `/api/invitations/${encodeURIComponent(raw)}` : null);
  const [previewItem, setPreviewItem] = useState<InvitationView | null>(null);
  const item = preview === null ? null : preview === '1' ? previewItem : liveItem;
  const setData = preview === '1' ? setPreviewItem : setLiveData;
  useEffect(() => {
    if (preview === '1' && liveItem)
      setPreviewItem({
        ...liveItem,
        state: 'sealed',
        amount: 147,
        revision: 1,
        coverInterest: false,
        publicId: null,
        telegramUrl: null,
      });
  }, [raw, preview, liveItem]);
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [reviewMagazine, setReviewMagazine] = useState(false);
  const [failure, setFailure] = useState('');
  const [message, setMessage] = useState('');
  const [payment, setPayment] = useState<{ message: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!raw || !item || preview === null || preview === '1') return;
    const visit = () => {
      if (document.visibilityState === 'visible')
        void api(`/api/invitations/${encodeURIComponent(raw)}/visit`, { visible: true }).catch(
          () => {}
        );
    };
    const timer = setTimeout(visit, 500);
    document.addEventListener('visibilitychange', visit);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visit);
    };
  }, [raw, item?.name, preview]);
  useEffect(() => {
    if (item) document.documentElement.lang = item.locale;
  }, [item]);
  useEffect(() => {
    if (preview !== '1' && raw && item && ['accepted', 'paid'].includes(item.state))
      api<{ message: string; url: string | null }>(`/api/invitations/${raw}/whatsapp`)
        .then(setPayment)
        .catch((value: Error) => setFailure(value.message));
  }, [raw, item, preview]);
  useEffect(() => {
    if (preview === '1' || !raw || item?.state !== 'accepted') return;
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible')
        api<InvitationView>(`/api/invitations/${raw}`)
          .then(setData)
          .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, [raw, item?.state, setData, preview]);
  const c = words[item?.locale ?? 'pt'];
  const previewInfo = {
    pt: {
      banner:
        'Prévia de conferência. Você pode abrir e percorrer o convite sem alterar o estado do destinatário. Cliques, aceites e interesse em capa não serão registrados.',
      accepted:
        'Aceite simulado nesta prévia. Nenhuma condição foi aceita e nenhum pagamento foi solicitado ao destinatário.',
    },
    en: {
      banner:
        'Review preview. You can open and explore the invitation without changing its recipient’s state. Clicks, decisions and cover interest are not recorded.',
      accepted:
        'Simulated acceptance in this preview. No terms have been accepted and no payment has been requested from the recipient.',
    },
    fr: {
      banner:
        'Aperçu de relecture. Vous pouvez parcourir l’invitation sans modifier l’état du destinataire. Les clics, décisions et intérêts pour la couverture ne sont pas enregistrés.',
      accepted:
        'Acceptation simulée dans cet aperçu. Aucune condition n’a été acceptée et aucun paiement n’a été demandé au destinataire.',
    },
  }[item?.locale ?? 'pt'];
  const act = async (action: string) => {
    if (!item || !raw || busy) return;
    setBusy(true);
    setFailure('');
    try {
      if (action === 'open') setOpening(true);
      let updated: InvitationView;
      if (preview === '1') {
        updated = { ...item, revision: item.revision + 1 };
        if (action === 'open' && item.state === 'sealed') updated.state = 'opened';
        else if (action === 'introduce' && item.state === 'opened') updated.state = 'introduced';
        else if (action === 'offer' && ['opened', 'introduced'].includes(item.state))
          updated.state = 'offered';
        else if (action === 'cover') updated.coverInterest = true;
        else if (action === 'accept' && item.state === 'offered') updated.state = 'accepted';
        else if (action === 'decline' && item.state === 'offered') {
          if (item.amount === 147) updated.amount = 97;
          else if (item.amount === 97) updated.amount = 47;
          else updated.state = 'declined';
        } else throw new Error('Esta ação não está disponível nesta etapa da prévia.');
      } else {
        updated = await api<InvitationView>(`/api/invitations/${raw}/action`, {
          action,
          revision: item.revision,
        });
      }
      if (action === 'open' && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        await new Promise((resolve) => setTimeout(resolve, 650));
      setData(updated);
    } catch (value) {
      setFailure((value as Error).message);
    } finally {
      setBusy(false);
      setOpening(false);
    }
  };
  return (
    <Shell quiet locale={item?.locale ?? 'pt'}>
      <div className={styles.stage}>
        {preview === '1' && <Notice>{previewInfo.banner}</Notice>}
        {(error || failure) && <Notice kind="error">{error || failure}</Notice>}
        {message && <Notice kind="success">{message}</Notice>}
        {raw === '' ? (
          <Empty title="Um convite tem um destinatário.">
            Abra o link pessoal enviado pela equipe da OZQARA.
          </Empty>
        ) : !item ? (
          !error && <Loading />
        ) : (
          <div lang={item.locale}>
            {item.state === 'sealed' ? (
              <section className={styles.sealed}>
                <div className="eyebrow">{c.sealed}</div>
                <h1>{c.personal}</h1>
                <p className="muted">
                  {c.reserved} <strong>{item.name}</strong>.
                </p>
                <button
                  className={`${styles.envelope} ${opening ? styles.opening : ''}`}
                  onClick={() => act('open')}
                  disabled={busy}
                  aria-label={c.open}
                >
                  <span className={styles.envelopeLetter}>
                    <span>OZQARA</span>
                    <span className="serif">{item.name}</span>
                  </span>
                  <span className={styles.envelopeBack} />
                  <span className={styles.envelopeFront} />
                  <span className={styles.envelopeFlap} />
                  <span className={styles.seal}>
                    <Mark size={27} />
                  </span>
                </button>
                <button className="button" onClick={() => act('open')} disabled={busy}>
                  {c.open} <ArrowRight size={17} />
                </button>
                <span className={styles.signature}>Força que encontra voz.</span>
              </section>
            ) : item.state === 'opened' ? (
              <section className={`${styles.paper} ${styles.letter}`}>
                <div className="eyebrow">{c.edition}</div>
                <h1>{c.letter}</h1>
                <p className={styles.salutation}>
                  {c.dear} {item.name},
                </p>
                {(item.reason || c.text).split(/\n\s*\n/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                <footer
                  className={styles.letterEnd}
                  aria-label={
                    item.locale === 'pt'
                      ? 'Remetente da carta'
                      : item.locale === 'fr'
                        ? 'Expéditrice de la lettre'
                        : 'Letter sender'
                  }
                >
                  <p className={styles.valediction}>
                    {item.locale === 'pt'
                      ? 'Com carinho,'
                      : item.locale === 'fr'
                        ? 'Bien à vous,'
                        : 'Warmly,'}
                  </p>
                  <p className={styles.senderSignature}>Tessa Valcur</p>
                  <p className={styles.senderBrand}>OZQARA</p>
                </footer>
                <div className={styles.letterActions}>
                  <button className="button" onClick={() => act('introduce')} disabled={busy}>
                    {c.next} <ArrowRight size={17} />
                  </button>
                </div>
              </section>
            ) : item.state === 'introduced' ||
              (['offered', 'accepted'].includes(item.state) && reviewMagazine) ? (
              <InvitationAbout
                locale={item.locale}
                busy={busy}
                reviewing={item.state !== 'introduced'}
                onContinue={() => {
                  if (item.state !== 'introduced') setReviewMagazine(false);
                  else void act('offer');
                }}
              />
            ) : item.state === 'offered' ? (
              <section className={styles.paper}>
                <button className="text-link" onClick={() => setReviewMagazine(true)}>
                  <BookOpen size={16} />
                  {c.next}
                </button>
                <div className="eyebrow">{c.edition}</div>
                <h1>{c.offer}</h1>
                {item.amount !== 147 && <p className={styles.support}>{c.supported}</p>}
                <div className={styles.price}>
                  <span className="micro muted">{c.contribution}</span>
                  <strong>€{item.amount}</strong>
                  <span className="muted">{c.single}</span>
                </div>
                <h2 className={styles.smallTitle}>{c.included}</h2>
                <ul className={styles.benefits}>
                  {c.items.map((value) => (
                    <li key={value}>
                      <Check size={17} />
                      <span>{value}</span>
                    </li>
                  ))}
                </ul>
                <p className={styles.duration}>
                  {item.locale === 'pt'
                    ? 'Sua matéria continua encontrável enquanto o site estiver no ar.'
                    : item.locale === 'fr'
                      ? 'Votre article reste accessible tant que le site est en ligne.'
                      : 'Your article remains discoverable while the website is online.'}
                </p>
                <div className={styles.offerActions}>
                  <button className="button" onClick={() => act('accept')} disabled={busy}>
                    {c.accept} <ArrowRight size={17} />
                  </button>
                  <button className={styles.refuse} onClick={() => act('decline')} disabled={busy}>
                    {c.decline}
                  </button>
                </div>
                <div className={styles.coverInterest}>
                  {item.coverInterest ? (
                    <p className="wine">
                      <Heart size={16} /> {c.cover}
                    </p>
                  ) : (
                    <button className="text-link" onClick={() => act('cover')} disabled={busy}>
                      {c.cover} <Sparkles size={15} />
                    </button>
                  )}
                  <small>{c.coverNote}</small>
                </div>
              </section>
            ) : item.state === 'accepted' ? (
              <section className={styles.paper}>
                <button className="text-link" onClick={() => setReviewMagazine(true)}>
                  <BookOpen size={16} />
                  {c.next}
                </button>
                <div className="eyebrow">
                  <Clock3 size={15} />
                  {c.pending}
                </div>
                <h1>{c.accepted}</h1>
                <p>{c.acceptedText}</p>
                <div className={styles.acceptedPrice}>
                  <span>{c.priceLabel}</span>
                  <strong>€{item.amount}</strong>
                </div>
                {preview === '1' ? (
                  <Notice>{previewInfo.accepted}</Notice>
                ) : payment?.url ? (
                  <a
                    className="button"
                    href={payment.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {c.whatsapp} <MessageCircle size={17} />
                  </a>
                ) : (
                  <Notice>{c.noWhatsapp}</Notice>
                )}
                {preview !== '1' && payment && (
                  <button
                    className="button secondary"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(payment.message);
                        setMessage(c.copyDone);
                      } catch {
                        window.prompt(c.copy, payment.message);
                      }
                    }}
                  >
                    {c.copy}
                  </button>
                )}
                <div className={styles.nextSteps}>
                  <span>
                    01 ·{' '}
                    {item.locale === 'pt'
                      ? 'Confirmação pela equipe'
                      : item.locale === 'fr'
                        ? 'Confirmation par l’équipe'
                        : 'Team confirmation'}
                  </span>
                  <span>02 · {c.card}</span>
                  <span>03 · Telegram</span>
                </div>
              </section>
            ) : item.state === 'paid' ? (
              <section className={styles.paper}>
                <div className="eyebrow">
                  <Check size={16} />
                  {c.confirmed}
                </div>
                <h1>{c.paid}</h1>
                <p>{c.paidText}</p>
                <div className={styles.presenceCard}>
                  <Mark size={37} />
                  <span className="micro">OZQARA · 01</span>
                  <h2>{item.name}</h2>
                  <p className="serif">Força que encontra voz.</p>
                </div>
                <div className={styles.offerActions}>
                  <a className="button" href={`/api/invitations/${raw}/card`}>
                    {c.card} <Download size={17} />
                  </a>
                  {item.publicId && (
                    <a className="button secondary" href={storyUrl(item.publicId)}>
                      {c.story} <BookOpen size={17} />
                    </a>
                  )}
                </div>
                <hr className="divider" />
                {item.telegramUrl ? (
                  <a
                    className="button"
                    href={item.telegramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {c.group} <ArrowUpRight size={17} />
                  </a>
                ) : (
                  <Notice>{c.groupWait}</Notice>
                )}
              </section>
            ) : (
              <section className={`${styles.paper} ${styles.farewell}`}>
                <Mark size={48} />
                <h1>{c.end}</h1>
                <p>{c.endText}</p>
                <a className="button secondary" href="/">
                  {c.home} <ArrowRight size={17} />
                </a>
              </section>
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}

export function Review() {
  const raw = useQuery('r');
  const { data, error, refresh } = useResource<ReviewView>(
    raw ? `/api/review/${encodeURIComponent(raw)}` : null
  );
  const [checked, setChecked] = useState(false);
  const [changes, setChanges] = useState(false);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [failure, setFailure] = useState('');
  const c = words[data?.locale ?? 'pt'];
  useEffect(() => {
    if (data) document.documentElement.lang = data.locale;
  }, [data]);
  const decide = async (decision: string) => {
    if (!data || !raw) return;
    setBusy(true);
    setFailure('');
    try {
      await api(`/api/review/${raw}`, { revision: data.source.revision, decision, comment });
      setMessage(decision === 'approve' ? c.approved : c.sent);
      setChanges(false);
      refresh();
    } catch (value) {
      setFailure((value as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Shell quiet locale={data?.locale ?? 'pt'}>
      <section className="section">
        <div className="container narrow" lang={data?.locale ?? 'pt'}>
          {(error || failure) && <Notice kind="error">{error || failure}</Notice>}
          {raw === '' ? (
            <Notice>{c.reviewLoad}</Notice>
          ) : !data ? (
            !error && <Loading />
          ) : (
            <>
              <div className="eyebrow">{c.sourceReview}</div>
              <h1>{c.reviewTitle}</h1>
              <p className="muted">{c.reviewIntro}</p>
              <span className="pill">
                {c.revision} {data.source.revision} · {data.locale.toUpperCase()}
              </span>
              <article className="review-paper">
                <h2>{data.source.title}</h2>
                <p className="serif wine">{data.name}</p>
                <p className="serif">{data.source.summary}</p>
                {data.photoCredit && (
                  <figure className="editorial-photo">
                    <img src={`/api/review/${raw}/photo`} alt={data.source.caption || data.name} />
                    <figcaption>{data.photoCredit}</figcaption>
                  </figure>
                )}
                <div className="body">{data.source.body}</div>
                {data.source.caption && (
                  <>
                    <hr className="divider" />
                    <small>{c.caption}</small>
                    <p>{data.source.caption}</p>
                  </>
                )}
              </article>
              {message && <Notice kind="success">{message}</Notice>}
              {data.approved ? (
                <Notice kind="success">{c.approved}</Notice>
              ) : (
                <>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(event) => setChecked(event.target.checked)}
                    />
                    {c.consent}
                  </label>
                  <div className="actions">
                    <button
                      className="button"
                      disabled={!checked || busy}
                      onClick={() => decide('approve')}
                    >
                      {c.approve} <Check size={17} />
                    </button>
                    <button
                      className="button secondary"
                      disabled={busy}
                      onClick={() => setChanges(!changes)}
                    >
                      {c.changes}
                    </button>
                  </div>
                  {changes && (
                    <form
                      onSubmit={(event) => {
                        event.preventDefault();
                        void decide('changes');
                      }}
                    >
                      <label className="field">
                        {c.changesLabel}
                        <textarea
                          required
                          minLength={3}
                          maxLength={4000}
                          value={comment}
                          onChange={(event) => setComment(event.target.value)}
                        />
                      </label>
                      <button className="button" disabled={busy}>
                        {c.send}
                      </button>
                    </form>
                  )}
                </>
              )}
            </>
          )}
        </div>
      </section>
    </Shell>
  );
}
