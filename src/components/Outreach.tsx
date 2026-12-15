'use client';
import { useEffect, useState } from 'react';
import { operator } from '@/lib/api';
import { locales, localeNames, type Participation, type Locale } from '@/domain/model';
import {
  factLabels,
  variants,
  type InstagramEvidence,
  type OutreachMessage,
  type OutreachMetric,
  type VariantId,
} from '@/domain/outreach';
import { Notice } from './Shell';
import styles from './operator.module.css';

type Contact = Pick<Participation, 'id' | 'name' | 'locale' | 'phone' | 'outreach'>;
type EvidenceDraft = { [K in keyof InstagramEvidence]?: InstagramEvidence[K] | undefined };
export function OutreachEditor({
  item,
  onUpdated,
}: {
  item: Contact;
  onUpdated?: () => Promise<void>;
}) {
  const [message, setMessage] = useState<OutreachMessage | null>(null);
  const [evidence, setEvidence] = useState<EvidenceDraft>(item.outreach?.instagram ?? {});
  const [variant, setVariant] = useState<VariantId | 'auto'>(item.outreach?.variant ?? 'auto');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [confirmSent, setConfirmSent] = useState(false);
  useEffect(() => {
    let active = true;
    operator<{ message: OutreachMessage | null }>(`/api/operator/cases/${item.id}/outreach`)
      .then(({ message: current }) => {
        if (!active) return;
        setMessage(current);
        if (current) {
          setEvidence(current.instagram);
          setVariant(current.variant);
        }
      })
      .catch((failure: Error) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [item.id]);
  const locked = !!message?.sentAt;
  const requiredFields =
    variant === 'auto' ? [] : variants.find((entry) => entry.id === variant)!.fields;
  const fields = Object.keys(factLabels).filter(
    (key) => key !== 'observation'
  ) as (keyof typeof factLabels)[];
  const visibleFields =
    variant === 'auto' ? fields : fields.filter((field) => requiredFields.includes(field));
  return (
    <div className={styles.outreach}>
      <h3>Mensagem personalizada pelo Instagram</h3>
      <p className="muted">
        Use fatos do perfil confirmado e preencha os textos em {localeNames[item.locale]}. A
        mensagem termina com o convite especial e seu link individual.
      </p>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      {loading ? (
        <p>Carregando mensagem…</p>
      ) : (
        <>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              setError('');
              setNotice('');
              try {
                const result = await operator<{ message: OutreachMessage }>(
                  `/api/operator/cases/${item.id}/outreach`,
                  { variant, instagram: evidence }
                );
                setMessage(result.message);
                setVariant(result.message.variant);
                setEvidence(result.message.instagram);
                setConfirmSent(false);
                setNotice('Mensagem preparada. Confira o texto antes de enviar.');
                await onUpdated?.();
              } catch (failure) {
                setError((failure as Error).message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <fieldset disabled={busy || locked} className={styles.outreachFields}>
              <div className={styles.twoCols}>
                <label className="field">
                  Perfil do Instagram
                  <input
                    type="url"
                    required
                    value={evidence.profileUrl ?? ''}
                    placeholder="https://www.instagram.com/perfil/"
                    onChange={(event) =>
                      setEvidence({ ...evidence, profileUrl: event.target.value })
                    }
                  />
                </label>
                <label className="field">
                  Publicação ou bio que comprova o fato
                  <input
                    type="url"
                    required
                    value={evidence.sourceUrl ?? ''}
                    placeholder="https://www.instagram.com/p/.../"
                    onChange={(event) =>
                      setEvidence({ ...evidence, sourceUrl: event.target.value })
                    }
                  />
                </label>
              </div>
              <label className="check">
                <input
                  type="checkbox"
                  required
                  checked={!!evidence.identityConfirmed}
                  onChange={(event) =>
                    setEvidence({
                      ...evidence,
                      identityConfirmed: event.target.checked ? true : undefined,
                    })
                  }
                />
                Confirmei que este perfil pertence ao contato
              </label>
              <label className="field">
                Fato observado no Instagram
                <textarea
                  required
                  minLength={5}
                  maxLength={400}
                  value={evidence.observation ?? ''}
                  placeholder="você criou a marca [nome] em [ano]"
                  onChange={(event) =>
                    setEvidence({ ...evidence, observation: event.target.value })
                  }
                />
              </label>
              <p className="muted">
                {variant === 'V13'
                  ? 'Use depois da confirmação do contato no WhatsApp. Ligue um fato real a um convite especial; os detalhes da proposta ficam no convite. A continuação não repete a saudação nem a apresentação da Tessa.'
                  : variant === 'V12'
                    ? 'No detalhe específico, escreva uma frase completa com o fato e sua origem. Na pauta, complete “uma matéria sobre…”. A fonte pode ser uma publicação ou bio; não precisa ser uma entrevista.'
                    : 'Complete a frase “Vi no seu Instagram que…”. Cite algo verificável; a sugestão de título é uma proposta da equipe.'}
              </p>
              <label className="field">
                Variação da mensagem
                <select
                  value={variant}
                  onChange={(event) => setVariant(event.target.value as VariantId | 'auto')}
                >
                  <option value="auto">
                    Automática · distribuir entre as variações compatíveis
                  </option>
                  {variants.map((entry) => (
                    <option value={entry.id} key={entry.id}>
                      {entry.id} · {entry.name}
                      {entry.manualOnly ? ' · escolha manual' : ''}
                    </option>
                  ))}
                </select>
              </label>
              {visibleFields.length > 0 && (
                <details open={variant !== 'auto'}>
                  <summary>Detalhes para as variações</summary>
                  <p className="muted">
                    Preencha os campos conhecidos. A distribuição automática considera somente as
                    variações com informações suficientes.
                  </p>
                  <div className={styles.twoCols}>
                    {visibleFields.map((field) => (
                      <label className="field" key={field}>
                        {factLabels[field]}
                        {requiredFields.includes(field) ? ' *' : ''}
                        <textarea
                          maxLength={400}
                          required={requiredFields.includes(field)}
                          value={evidence[field] ?? ''}
                          onChange={(event) =>
                            setEvidence({ ...evidence, [field]: event.target.value })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </details>
              )}
              {!locked && (
                <button className="button secondary small" disabled={busy}>
                  Preparar mensagem
                </button>
              )}
            </fieldset>
          </form>
          {message && (
            <div className={styles.linkBox}>
              <strong>
                {message.variant} · {variants.find((entry) => entry.id === message.variant)?.name}
              </strong>
              <textarea
                aria-label={`Mensagem de WhatsApp para ${item.name}`}
                rows={12}
                readOnly
                value={message.message}
              />
              {!message.active ? (
                <Notice kind="error">
                  O link foi substituído. Este convite está indisponível para envio.
                </Notice>
              ) : (
                <div className="actions">
                  <button
                    className="button small"
                    disabled={busy}
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(message.message);
                        setNotice('Mensagem copiada. Confirme o envio depois de encaminhá-la.');
                      } catch {
                        setError('Selecione e copie o texto da mensagem acima.');
                      }
                    }}
                  >
                    Copiar mensagem
                  </button>
                  <a
                    className="button secondary small"
                    href={message.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Prévia do convite
                  </a>
                  {item.phone && (
                    <a
                      className="button secondary small"
                      href={`https://wa.me/${item.phone.replace(/\D/g, '')}?text=${encodeURIComponent(message.message)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Abrir no WhatsApp
                    </a>
                  )}
                </div>
              )}
              {locked ? (
                <p>
                  Envio confirmado em {new Date(message.sentAt!).toLocaleString('pt-PT')}.{' '}
                  {message.clickedAt ? 'Link aberto.' : 'Aguardando abertura do link.'}
                </p>
              ) : (
                message.active && (
                  <>
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={confirmSent}
                        onChange={(event) => setConfirmSent(event.target.checked)}
                      />
                      Enviei esta mensagem para {item.name}
                    </label>
                    <button
                      className="button small"
                      disabled={!confirmSent || busy}
                      onClick={async () => {
                        setBusy(true);
                        setError('');
                        try {
                          const result = await operator<{ message: OutreachMessage }>(
                            `/api/operator/cases/${item.id}/outreach/sent`,
                            { messageId: message.id }
                          );
                          setMessage(result.message);
                          setNotice(
                            'Envio confirmado. A mensagem entrou na comparação das variações.'
                          );
                          await onUpdated?.();
                        } catch (failure) {
                          setError((failure as Error).message);
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      Confirmar envio realizado
                    </button>
                  </>
                )
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export function OutreachMetrics() {
  const [metrics, setMetrics] = useState<OutreachMetric[]>([]);
  const [locale, setLocale] = useState<Locale | ''>('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function load() {
    setBusy(true);
    setError('');
    try {
      setMetrics(
        (
          await operator<{ metrics: OutreachMetric[] }>(
            `/api/operator/outreach-metrics${locale ? `?locale=${locale}` : ''}`
          )
        ).metrics
      );
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    void load();
  }, [locale]);
  const totals = metrics.reduce(
    (sum, row) => ({ sent: sum.sent + row.sent, clicked: sum.clicked + row.clicked }),
    { sent: 0, clicked: 0 }
  );
  return (
    <section className={styles.panel}>
      <h2>Resultados das mensagens</h2>
      <p>
        Taxa de clique: links abertos por convites enviados. Cada convite conta uma vez, mesmo com
        várias visitas.
      </p>
      <p className="muted">
        Confirme os envios após encaminhar as mensagens. Copiar o texto, abrir o WhatsApp e
        consultar a prévia não confirmam envio. Aberturas são registradas quando a página é exibida
        no navegador; prévias de links e consultas da equipe ficam fora da taxa.
      </p>
      <div className="actions">
        <label className="field">
          Idioma da comparação
          <select value={locale} onChange={(event) => setLocale(event.target.value as Locale | '')}>
            <option value="">Todos</option>
            {locales.map((entry) => (
              <option key={entry} value={entry}>
                {localeNames[entry]}
              </option>
            ))}
          </select>
        </label>
        <button className="button secondary small" disabled={busy} onClick={() => void load()}>
          Atualizar resultados
        </button>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      <p>
        {totals.sent} envios confirmados · {totals.clicked} aberturas únicas
      </p>
      <div
        className={styles.tableScroll}
        tabIndex={0}
        role="region"
        aria-label={`Resultados das ${variants.length} variações`}
      >
        <table className={`${styles.batchTable} ${styles.metricsTable}`}>
          <caption>Comparação das {variants.length} variações de mensagem</caption>
          <thead>
            <tr>
              <th>Variação</th>
              <th>Preparadas</th>
              <th>Enviadas</th>
              <th>Aberturas</th>
              <th>Taxa de clique</th>
              <th>Avançaram</th>
              <th>Aceitaram</th>
              <th>Pagaram</th>
            </tr>
          </thead>
          <tbody>
            {metrics.map((row) => (
              <tr key={row.variant}>
                <td>
                  {row.variant} · {row.name}
                </td>
                <td>{row.prepared}</td>
                <td>{row.sent}</td>
                <td>{row.clicked}</td>
                <td>
                  {row.ctr === null
                    ? '—'
                    : `${(row.ctr * 100).toLocaleString('pt-PT', { maximumFractionDigits: 1 })}%`}
                </td>
                <td>{row.progressed}</td>
                <td>{row.accepted}</td>
                <td>{row.paid}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted">
        Compare grupos semelhantes e o mesmo período desde o envio. A distribuição depende dos dados
        disponíveis para cada pessoa; poucos envios ainda não permitem escolher uma vencedora.
      </p>
    </section>
  );
}
