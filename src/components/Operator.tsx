'use client';
import { useEffect, useState, type FormEvent } from 'react';
import {
  Plus,
  ArrowUpRight,
  Copy,
  Check,
  RefreshCw,
  ChevronRight,
  ShieldCheck,
  ExternalLink,
  Archive,
  Globe2,
} from 'lucide-react';
import { Brand, Notice, Loading } from './Shell';
import { BatchInvitations } from './BatchInvitations';
import { OutreachEditor, OutreachMetrics } from './Outreach';
import { operator, storyUrl } from '@/lib/api';
import {
  type Participation,
  type TextVersion,
  locales,
  localeNames,
  MAX_INVITATION_LETTER_LENGTH,
} from '@/domain/model';
import styles from './operator.module.css';

type VilaPhoto = {
  id: string;
  status: string;
  name: string;
  report?: { kind?: string };
  metadata?: { author?: string };
};
type Detail = {
  item: Participation;
  blockers: string[];
  events: { actor: string; kind: string; at: string; detail: unknown }[];
};
const stages = [
  'Convite e pagamento',
  'Materiais da Vila',
  'Redação e aprovação',
  'Traduções',
  'Publicação e arquivo',
];
const statusName: Record<string, string> = {
  sealed: 'Convite preparado',
  opened: 'Carta aberta',
  introduced: 'Conhecendo a revista',
  offered: 'Proposta apresentada',
  accepted: 'Aguardando pagamento',
  paid: 'Participação confirmada',
  declined: 'Convite encerrado',
};
function formData(event: FormEvent<HTMLFormElement>): FormData {
  event.preventDefault();
  return new FormData(event.currentTarget);
}
const value = (data: FormData, field: string) => String(data.get(field) ?? '');
function TextFields({ source }: { source?: TextVersion | null | undefined }) {
  return (
    <>
      <label className="field">
        Título
        <input
          name="title"
          minLength={3}
          maxLength={160}
          required
          defaultValue={source?.title ?? ''}
        />
      </label>
      <label className="field">
        Resumo público
        <textarea
          name="summary"
          minLength={20}
          maxLength={1200}
          required
          defaultValue={source?.summary ?? ''}
        />
      </label>
      <label className="field">
        Texto completo para o PDF
        <textarea
          name="body"
          rows={12}
          minLength={60}
          maxLength={60000}
          required
          defaultValue={source?.body ?? ''}
        />
      </label>
      <label className="field">
        Legenda e créditos
        <textarea name="caption" rows={2} maxLength={1000} defaultValue={source?.caption ?? ''} />
      </label>
    </>
  );
}
const textFrom = (data: FormData) => ({
  title: value(data, 'title'),
  summary: value(data, 'summary'),
  body: value(data, 'body'),
  caption: value(data, 'caption'),
});
export function Operator() {
  const [items, setItems] = useState<Participation[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [selected, setSelected] = useState('');
  const [creating, setCreating] = useState(false);
  const [batching, setBatching] = useState(false);
  const [showMetrics, setShowMetrics] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const [message, setMessage] = useState('');
  const [step, setStep] = useState(0);
  const [inviteUrl, setInviteUrl] = useState('');
  const [reviewUrl, setReviewUrl] = useState('');
  const [vilaInfo, setVilaInfo] = useState<unknown>(null);
  const [demo, setDemo] = useState(true);
  async function load(id = selected) {
    const listing = await operator<{ items: Participation[]; demo: boolean }>(
      '/api/operator/cases'
    );
    setItems(listing.items);
    setDemo(listing.demo);
    if (id) setDetail(await operator<Detail>(`/api/operator/cases/${id}`));
    setLoading(false);
  }
  useEffect(() => {
    void load().catch((error: Error) => {
      setFailure(error.message);
      setLoading(false);
    });
  }, []);
  useEffect(() => {
    if (!selected) return;
    setInviteUrl('');
    setReviewUrl('');
    setVilaInfo(null);
    operator<Detail>(`/api/operator/cases/${selected}`)
      .then(setDetail)
      .catch((error: Error) => setFailure(error.message));
  }, [selected]);
  async function run(action: string, data: unknown = {}) {
    if (!selected || busy) return;
    setBusy(true);
    setFailure('');
    setMessage('');
    try {
      const result = await operator<{ inviteUrl?: string; reviewUrl?: string }>(
        `/api/operator/cases/${selected}/${action}`,
        data
      );
      if (result.inviteUrl) setInviteUrl(result.inviteUrl);
      if (result.reviewUrl) setReviewUrl(result.reviewUrl);
      await load(selected);
      setMessage(
        action === 'publish'
          ? 'Publicação local liberada. A mesma URL agora mostra a matéria.'
          : 'Registro salvo.'
      );
    } catch (error) {
      setFailure((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Link copiado.');
    } catch {
      window.prompt('Copie este conteúdo', text);
    }
  }
  const photos =
    (vilaInfo as { materials?: VilaPhoto[] } | null)?.materials?.filter(
      (photo) => photo.status === 'usable' && photo.report?.kind === 'image'
    ) ?? [];
  const item = detail?.item;
  const progress = item
    ? [
        !!item.paidAt,
        item.received,
        !!item.approval && item.approval.revision === item.source?.revision,
        locales.every((locale) => item.translations[locale]?.reviewed),
        !!item.publishedAt,
      ]
    : [];
  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <Brand />
        <span>
          <ShieldCheck size={15} /> Operação editorial · local
        </span>
        <a href="/" className="text-link">
          Ver site <ArrowUpRight size={16} />
        </a>
      </header>
      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div className={styles.sideHead}>
            <span className="micro muted">PARTICIPAÇÕES</span>
            <button
              className="icon-button"
              title="Criar convite"
              aria-label="Criar convite"
              onClick={() => {
                setCreating(true);
                setShowMetrics(false);
                setBatching(false);
                setDetail(null);
                setSelected('');
                setFailure('');
              }}
            >
              <Plus size={19} />
            </button>
          </div>
          {items.length === 0 && !loading && <p className="muted">Comece criando um convite.</p>}
          {items.map((row) => (
            <button
              key={row.id}
              className={`${styles.caseButton} ${selected === row.id ? styles.active : ''}`}
              onClick={() => {
                setSelected(row.id);
                setShowMetrics(false);
                setBatching(false);
                setCreating(false);
                setMessage('');
                setStep(0);
              }}
            >
              <strong>{row.name}</strong>
              <span>
                {row.locale.toUpperCase()} ·{' '}
                {row.closedAt
                  ? 'Grupo encerrado'
                  : row.publishedAt
                    ? 'Publicada'
                    : statusName[row.state]}
              </span>
              <ChevronRight size={15} />
            </button>
          ))}
          <div className={styles.sideFoot}>
            {demo ? 'ENSAIO COM DADOS FICTÍCIOS' : 'OPERAÇÃO LOCAL'}
            <p>
              Este console não está exposto na internet. Não envia mensagens ou confirma valores no
              banco.
            </p>
            <a href="/privacidade/">Privacidade</a>
          </div>
        </aside>
        <main className={styles.content}>
          <div className={styles.contentTop}>
            <div>
              <div className="eyebrow">DA PRIMEIRA CARTA À HISTÓRIA PUBLICADA</div>
              <h1>Um cuidado em cada etapa.</h1>
            </div>
            <div className="actions">
              <button
                className="button secondary small"
                onClick={() => {
                  setShowMetrics(true);
                  setBatching(false);
                  setCreating(false);
                  setSelected('');
                  setDetail(null);
                }}
              >
                Resultados das mensagens
              </button>
              <button
                className="button secondary small"
                onClick={() => {
                  setBatching(true);
                  setShowMetrics(false);
                  setCreating(false);
                  setSelected('');
                  setDetail(null);
                  setFailure('');
                  setMessage('');
                }}
              >
                Convites em lote
              </button>
              <button
                className="icon-button"
                aria-label="Atualizar registros"
                onClick={() => void load().catch((error: Error) => setFailure(error.message))}
              >
                <RefreshCw size={18} />
              </button>
            </div>
          </div>
          {failure && <Notice kind="error">{failure}</Notice>}
          {message && <Notice kind="success">{message}</Notice>}
          {loading ? (
            <Loading />
          ) : showMetrics ? (
            <OutreachMetrics />
          ) : batching ? (
            <BatchInvitations onCreated={() => load('')} />
          ) : creating ? (
            <section className={styles.panel}>
              <h2>Prepare um convite.</h2>
              <p className="muted">
                Personalize apenas com informações verificadas. Sem mensagem específica, a carta usa
                a apresentação da revista. Área de atuação e assuntos serão respondidos pelo
                participante na Vila, após o pagamento.
              </p>
              <form
                onSubmit={async (event) => {
                  const data = formData(event);
                  setBusy(true);
                  setFailure('');
                  try {
                    const created = await operator<{ item: Participation; inviteUrl: string }>(
                      '/api/operator/cases',
                      {
                        name: value(data, 'name'),
                        locale: value(data, 'locale'),
                        reason: value(data, 'reason'),
                      }
                    );
                    setCreating(false);
                    setSelected(created.item.id);
                    await load(created.item.id);
                    setInviteUrl(created.inviteUrl);
                    setStep(0);
                    setMessage('Convite criado. Copie o link antes de sair desta tela.');
                  } catch (error) {
                    setFailure((error as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <div className={styles.twoCols}>
                  <label className="field">
                    Nome da pessoa
                    <input name="name" required minLength={2} maxLength={120} />
                  </label>
                  <label className="field">
                    Idioma preferido
                    <select name="locale">
                      {locales.map((locale) => (
                        <option key={locale} value={locale}>
                          {localeNames[locale]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                <label className="field">
                  Mensagem específica para esta pessoa (opcional)
                  <textarea name="reason" maxLength={800} />
                </label>
                <button className="button" disabled={busy}>
                  Criar convite <Plus size={17} />
                </button>
              </form>
            </section>
          ) : item ? (
            <>
              <div className={styles.caseHeading}>
                <div>
                  <h2>{item.name}</h2>
                  <span className="pill">{statusName[item.state]}</span>{' '}
                  <span className="pill">{localeNames[item.locale]}</span>
                  {item.coverInterest && <span className="pill">Interesse em capa · avaliar</span>}
                </div>
                <span className="micro muted">REF. {item.id.slice(0, 10)}</span>
              </div>
              <nav className={styles.steps} aria-label="Etapas da participação">
                {stages.map((label, index) => (
                  <button
                    key={label}
                    className={step === index ? styles.selectedStep : ''}
                    aria-current={step === index ? 'step' : undefined}
                    onClick={() => {
                      setStep(index);
                      setMessage('');
                    }}
                  >
                    <span>{progress[index] ? <Check size={13} /> : `0${index + 1}`}</span>
                    {label}
                  </button>
                ))}
              </nav>
              <section className={styles.panel} key={`${item.id}-${step}`}>
                {step === 0 && (
                  <>
                    <h2>Um convite pessoal.</h2>
                    <OutreachEditor key={item.id} item={item} />
                    <details>
                      <summary>Editar a carta dentro do convite</summary>
                      <form
                        onSubmit={(event) => {
                          const data = formData(event);
                          void run('invitation-copy', { reason: value(data, 'reason') });
                        }}
                      >
                        <label className="field">
                          Carta personalizada
                          <textarea
                            name="reason"
                            minLength={5}
                            maxLength={MAX_INVITATION_LETTER_LENGTH}
                            rows={14}
                            required
                            defaultValue={item.reason}
                          />
                        </label>
                        <button className="button secondary small" disabled={busy}>
                          Salvar carta e manter o link
                        </button>
                      </form>
                    </details>
                    <p className="muted">
                      A pessoa vê somente a condição atual. Os próximos valores aparecem após as
                      recusas correspondentes.
                    </p>
                    {inviteUrl ? (
                      <div className={styles.linkBox}>
                        <span className="micro">LINK INDIVIDUAL</span>
                        <a
                          href={`${inviteUrl}&preview=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Abrir convite <ExternalLink size={15} />
                        </a>
                        <code>{inviteUrl}</code>
                        <div className="actions">
                          <button className="button small" onClick={() => void copy(inviteUrl)}>
                            <Copy size={15} /> Copiar link
                          </button>
                        </div>
                      </div>
                    ) : (
                      <Notice>
                        O link privado é exibido quando criado. Se não o guardou, gere outro; o
                        anterior será invalidado.
                      </Notice>
                    )}
                    <button
                      className="button secondary small"
                      disabled={busy}
                      onClick={() => void run('invite-link')}
                    >
                      Gerar novo link de convite
                    </button>
                    <hr className="divider" />
                    <h3>Pagamento fora do site</h3>
                    {item.paidAt ? (
                      <Notice kind="success">
                        Recebimento registrado em {new Date(item.paidAt).toLocaleString('pt-PT')}.
                        Referência: {item.paymentReference}. A URL de espera já está disponível.
                      </Notice>
                    ) : item.state === 'accepted' ? (
                      <form
                        onSubmit={(event) => {
                          const data = formData(event);
                          void run('payment', { reference: value(data, 'reference') });
                        }}
                      >
                        <p>
                          Condição aceita: <strong>€{item.acceptedAmount}</strong>
                        </p>
                        <label className="field">
                          Referência do recebimento conferido
                          <input
                            name="reference"
                            minLength={4}
                            maxLength={200}
                            required
                            placeholder="Referência de transferência / Pix"
                          />
                        </label>
                        <label className="check">
                          <input type="checkbox" required />
                          Conferi o recebimento na conta. Um comprovante enviado, sozinho, não
                          confirma o pagamento.
                        </label>
                        <button className="button" disabled={busy}>
                          Confirmar recebimento
                        </button>
                      </form>
                    ) : (
                      <p className="muted">
                        A confirmação fica disponível após a pessoa aceitar a proposta no convite.
                      </p>
                    )}
                    {item.publicId && (
                      <p>
                        <a
                          href={storyUrl(item.publicId)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-link"
                        >
                          Abrir o link estável da matéria <ArrowUpRight size={16} />
                        </a>
                      </p>
                    )}
                  </>
                )}
                {step === 1 && (
                  <>
                    <h2>Materiais e acompanhamento.</h2>
                    <p className="muted">
                      O participante entrega os materiais no grupo privado do Telegram, com a Vila e
                      a equipe. Primeiro responde sua área de atuação e os assuntos que deseja
                      abordar; depois, os detalhes da matéria. O site não pede upload nem ZIP.
                    </p>
                    {!item.paidAt ? (
                      <Notice>Confirme o pagamento antes de abrir a captura.</Notice>
                    ) : (
                      <>
                        <h3>Vínculo com a Vila</h3>
                        {item.vilaCaseId ? (
                          <Notice kind="success">
                            Caso vinculado: {item.vilaCaseId}. Atendimento em{' '}
                            {localeNames[item.locale]}.
                          </Notice>
                        ) : (
                          <button
                            className="button"
                            disabled={busy}
                            onClick={() => void run('vila-create')}
                          >
                            Criar caso isolado na Vila
                          </button>
                        )}
                        <form
                          onSubmit={(event) => {
                            const data = formData(event);
                            void run('group', { url: value(data, 'url') });
                          }}
                        >
                          <label className="field">
                            Convite do grupo privado criado pela equipe
                            <input
                              name="url"
                              type="url"
                              required
                              defaultValue={item.telegramUrl ?? ''}
                              placeholder="https://t.me/+…"
                            />
                          </label>
                          <button className="button secondary small" disabled={busy}>
                            Vincular acesso ao grupo
                          </button>
                        </form>
                        {item.vilaCaseId && (
                          <>
                            <hr className="divider" />
                            <div className="actions">
                              <a
                                className="button secondary small"
                                href={`http://127.0.0.1:${typeof window === 'undefined' ? 3102 : Number(location.port) + 2}`}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Abrir Vila local <ArrowUpRight size={16} />
                              </a>
                              <button
                                className="button secondary small"
                                disabled={busy}
                                onClick={async () => {
                                  try {
                                    setVilaInfo(
                                      await operator(`/api/operator/cases/${selected}/vila`)
                                    );
                                  } catch (error) {
                                    setFailure((error as Error).message);
                                  }
                                }}
                              >
                                Conferir coleta e validações
                              </button>
                              <button
                                className="button small"
                                disabled={busy}
                                onClick={() => void run('vila-import')}
                              >
                                Receber F02 conferido
                              </button>
                            </div>
                            {demo && (
                              <div className={styles.demoBox}>
                                <strong>Ensaio sem participante real</strong>
                                <p>
                                  Preenche uma coleta fictícia de texto, com autorizações e recibo
                                  de ensaio. Não simula validação de fotografias nem envia mensagens
                                  ao Telegram.
                                </p>
                                <button
                                  className="button secondary small"
                                  disabled={busy}
                                  onClick={() => void run('demo-capture')}
                                >
                                  Receber materiais fictícios da Vila
                                </button>
                              </div>
                            )}
                          </>
                        )}
                        {item.received && (
                          <Notice kind="success">
                            F02 recebido com integridade conferida. A entrega não significa
                            aprovação do texto ou publicação.
                          </Notice>
                        )}
                        {photos.length > 0 && (
                          <div>
                            <h3>Fotografias validadas</h3>
                            <p className="muted">
                              Selecionar uma foto exige nova conferência da matéria e de suas
                              versões.
                            </p>
                            {photos.map((photo) => (
                              <div className="notice" key={photo.id}>
                                <strong>{photo.name}</strong>
                                <p>{photo.metadata?.author}</p>
                                <button
                                  className="button secondary small"
                                  disabled={busy}
                                  onClick={() => void run('photo', { material: photo.id })}
                                >
                                  Usar esta fotografia na matéria
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        {item.photo && (
                          <Notice kind="success">
                            Fotografia selecionada e vinculada ao crédito informado.
                          </Notice>
                        )}
                        {vilaInfo !== null && (
                          <details>
                            <summary>Registro privado da coleta e relatórios por arquivo</summary>
                            <pre className={styles.json}>{JSON.stringify(vilaInfo, null, 2)}</pre>
                          </details>
                        )}
                      </>
                    )}
                  </>
                )}
                {step === 2 && (
                  <>
                    <h2>Escrever com a pessoa.</h2>
                    <p className="muted">
                      Idioma da redação e da aprovação: <strong>{localeNames[item.locale]}</strong>.
                      Uma alteração da fonte remove a prontidão das traduções e exige nova
                      conferência.
                    </p>
                    {item.profileCollectedAt ? (
                      <div className={styles.profileSummary}>
                        <strong>Perfil respondido pelo participante na Vila</strong>
                        <p>Área de atuação: {item.area}</p>
                        <p>Assuntos: {item.subjects.join(', ')}</p>
                      </div>
                    ) : item.profileCollectedAt === null ? (
                      <Notice>
                        Antes do relato, a Vila solicita a área de atuação e os assuntos ao
                        participante.
                      </Notice>
                    ) : null}
                    {!item.received || item.profileCollectedAt === null ? (
                      <Notice>Receba o F02 antes de preparar a matéria.</Notice>
                    ) : (
                      <>
                        <form
                          key={item.source?.revision ?? 0}
                          onSubmit={(event) => {
                            const data = formData(event);
                            void run('source', textFrom(data));
                          }}
                        >
                          <TextFields source={item.source} />
                          <button className="button" disabled={busy}>
                            Salvar versão da matéria
                          </button>
                        </form>
                        {item.source && (
                          <>
                            <hr className="divider" />
                            <h3>Aprovação pelo participante</h3>
                            {item.approval ? (
                              <Notice kind="success">
                                Versão {item.approval.revision} aprovada em{' '}
                                {localeNames[item.approval.language]}.
                              </Notice>
                            ) : (
                              <p className="muted">
                                Gere o link de revisão e envie à pessoa pelo atendimento. O recibo
                                de materiais não substitui sua aprovação.
                              </p>
                            )}
                            <button
                              className="button secondary"
                              disabled={busy}
                              onClick={() => void run('review-link')}
                            >
                              Gerar link de revisão
                            </button>
                            {reviewUrl && (
                              <div className={styles.linkBox}>
                                <a href={reviewUrl} target="_blank" rel="noopener noreferrer">
                                  Abrir revisão no idioma da pessoa <ArrowUpRight size={15} />
                                </a>
                                <code>{reviewUrl}</code>
                                <button
                                  className="button small"
                                  onClick={() => void copy(reviewUrl)}
                                >
                                  Copiar link
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </>
                    )}
                  </>
                )}
                {step === 3 && (
                  <>
                    <h2>Uma história em três idiomas.</h2>
                    <p className="muted">
                      As traduções partem da revisão aprovada. A equipe insere e confere as versões;
                      nenhum texto é declarado traduzido automaticamente sem ferramenta configurada.
                    </p>
                    {!item.approval || item.approval.revision !== item.source?.revision ? (
                      <Notice>Aprove a versão-fonte antes de preparar as traduções.</Notice>
                    ) : (
                      locales.map((locale) => (
                        <details
                          className={styles.translation}
                          key={locale}
                          open={!item.translations[locale]?.reviewed}
                        >
                          <summary>
                            <Globe2 size={17} />
                            {localeNames[locale]}
                            <span className="pill">
                              {locale === item.locale
                                ? 'Fonte aprovada'
                                : item.translations[locale]?.reviewed
                                  ? 'Revisada'
                                  : 'Pendente'}
                            </span>
                          </summary>
                          {locale === item.locale ? (
                            <p className="muted">
                              A versão aprovada pelo participante é reutilizada neste idioma.
                            </p>
                          ) : (
                            <form
                              key={item.translations[locale]?.revision ?? 0}
                              lang={locale}
                              onSubmit={(event) => {
                                const data = formData(event);
                                void run('translation', {
                                  ...textFrom(data),
                                  locale,
                                  reviewed: data.get('reviewed') === 'on',
                                });
                              }}
                            >
                              <TextFields source={item.translations[locale]} />
                              <label className="check">
                                <input
                                  type="checkbox"
                                  name="reviewed"
                                  defaultChecked={item.translations[locale]?.reviewed ?? false}
                                />
                                Conferi a fidelidade desta tradução à revisão{' '}
                                {item.source?.revision} da fonte aprovada.
                              </label>
                              <button className="button small" disabled={busy}>
                                Salvar {locale.toUpperCase()}
                              </button>
                            </form>
                          )}
                        </details>
                      ))
                    )}
                  </>
                )}
                {step === 4 && (
                  <>
                    <h2>Publicar e preservar.</h2>
                    <h3>Autorizações públicas</h3>
                    <form
                      onSubmit={(event) => {
                        const data = formData(event);
                        void run('permissions', {
                          publicNameAllowed: data.get('publicNameAllowed') === 'on',
                          profileAllowed: data.get('profileAllowed') === 'on',
                          contactAllowed: data.get('contactAllowed') === 'on',
                          contact: value(data, 'contact'),
                          evidence: value(data, 'evidence'),
                        });
                      }}
                    >
                      <label className="check">
                        <input
                          type="checkbox"
                          name="publicNameAllowed"
                          defaultChecked={item.publicNameAllowed}
                        />
                        A publicação do nome na matéria está autorizada.
                      </label>
                      <label className="check">
                        <input
                          type="checkbox"
                          name="profileAllowed"
                          defaultChecked={item.profileAllowed}
                        />
                        Há autorização específica para perfil no Conecte-se.
                      </label>
                      <label className="check">
                        <input
                          type="checkbox"
                          name="contactAllowed"
                          defaultChecked={item.contactAllowed}
                        />
                        Há autorização para divulgar este contato.
                      </label>
                      <label className="field">
                        Contato público autorizado
                        <input
                          name="contact"
                          type="url"
                          defaultValue={item.contact}
                          placeholder="https://…"
                        />
                      </label>
                      <label className="field">
                        Referência da autorização e conferência
                        <textarea
                          name="evidence"
                          minLength={10}
                          maxLength={2000}
                          required
                          placeholder="Mensagem / finalidade / versão / responsável"
                        />
                      </label>
                      <button className="button secondary small" disabled={busy}>
                        Registrar autorizações
                      </button>
                    </form>
                    <hr className="divider" />
                    <h3>Conferência para lançamento</h3>
                    {detail.blockers.length ? (
                      <ul className={styles.blockers}>
                        {detail.blockers.map((blocker) => (
                          <li key={blocker}>{blocker}</li>
                        ))}
                      </ul>
                    ) : (
                      <Notice kind="success">
                        Fonte aprovada e três versões revisadas. A publicação gera os PDFs e confere
                        sua vinculação à mesma revisão.
                      </Notice>
                    )}
                    <button
                      className="button"
                      disabled={busy || detail.blockers.length > 0 || !!item.closedAt}
                      onClick={() => void run('publish')}
                    >
                      Gerar PDFs e publicar localmente <ArrowUpRight size={17} />
                    </button>
                    {item.publishedAt && item.publicId && (
                      <div className={styles.linkBox}>
                        <a href={storyUrl(item.publicId)} target="_blank" rel="noopener noreferrer">
                          Ver matéria publicada <ExternalLink size={15} />
                        </a>
                        <div className="actions">
                          {locales.map((locale) => (
                            <a
                              className="text-link"
                              key={locale}
                              href={`/api/stories/${item.publicId}/pdf?lang=${locale}`}
                              target="_blank"
                              rel="noopener"
                            >
                              PDF {locale.toUpperCase()}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                    <hr className="divider" />
                    <h3>Arquivo da edição e grupo</h3>
                    <form
                      onSubmit={(event) => {
                        formData(event);
                        void run('archive', { editionCompleted: true });
                      }}
                    >
                      <label className="check">
                        <input type="checkbox" required />A edição foi concluída. Podemos preparar o
                        arquivo final desta participação.
                      </label>
                      <button className="button secondary" disabled={busy || !item.publishedAt}>
                        Arquivar e testar recuperação <Archive size={16} />
                      </button>
                    </form>
                    {item.archiveAt && (
                      <>
                        <Notice kind="success">
                          Arquivo gerado, hashes conferidos e recuperação local testada. Faça e
                          confira também a cópia independente antes do encerramento.
                        </Notice>
                        <form
                          onSubmit={(event) => {
                            const data = formData(event);
                            void run('close', {
                              mode: value(data, 'mode'),
                              independentBackup: true,
                              cutoffNotified: true,
                              evidence: value(data, 'evidence'),
                            });
                          }}
                        >
                          <label className="check">
                            <input type="checkbox" required />A cópia independente está preservada e
                            conferida.
                          </label>
                          <label className="check">
                            <input type="checkbox" required />O aviso final e o corte de atendimento
                            foram documentados, incluindo as últimas interações.
                          </label>
                          <label className="field">
                            Ação feita pelo responsável no Telegram
                            <select name="mode">
                              <option value="archived">Arquivado operacionalmente</option>
                              <option value="deleted">Grupo excluído pelo responsável</option>
                            </select>
                          </label>
                          <label className="field">
                            Evidência do procedimento
                            <textarea name="evidence" minLength={15} maxLength={2000} required />
                          </label>
                          <button className="button secondary" disabled={busy || !!item.closedAt}>
                            Registrar encerramento do grupo
                          </button>
                        </form>
                      </>
                    )}
                    {item.closedAt && (
                      <Notice kind="success">
                        Encerramento registrado. A URL pública da matéria continua disponível.
                      </Notice>
                    )}
                  </>
                )}
              </section>
              <details className={styles.audit}>
                <summary>Histórico desta participação</summary>
                {detail.events.map((event, index) => (
                  <div key={index}>
                    <span>{new Date(event.at).toLocaleString('pt-PT')}</span>
                    <strong>{event.kind}</strong>
                    <small>{event.actor}</small>
                    <pre>{JSON.stringify(event.detail, null, 2)}</pre>
                  </div>
                ))}
              </details>
            </>
          ) : (
            <section className={styles.welcome}>
              <ShieldCheck size={46} />
              <h2>Histórias bem acompanhadas.</h2>
              <p>
                Crie um convite para começar ou selecione uma participação ao lado. Cada etapa
                mantém seu registro e sua responsabilidade.
              </p>
              <button className="button" onClick={() => setCreating(true)}>
                Preparar primeiro convite <Plus size={17} />
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
