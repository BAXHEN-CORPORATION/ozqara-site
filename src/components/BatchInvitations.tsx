'use client';
import { useEffect, useRef, useState } from 'react';
import { Copy, Download, ArrowUpRight } from 'lucide-react';
import { operator } from '@/lib/api';
import { locales, localeNames, type Locale } from '@/domain/model';
import {
  duplicateNames,
  parseBatch,
  MAX_BATCH_SIZE,
  type BatchRow,
  type BatchResult,
  type BatchSummary,
} from '@/domain/batch';
import { Notice } from './Shell';
import { OutreachEditor } from './Outreach';
import styles from './operator.module.css';

export function BatchInvitations({ onCreated }: { onCreated: () => Promise<void> }) {
  const [text, setText] = useState('');
  const [locale, setLocale] = useState<Locale>('pt');
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<BatchRow[] | null>(null);
  const [allowDuplicates, setAllowDuplicates] = useState(false);
  const [result, setResult] = useState<BatchResult | null>(null);
  const [history, setHistory] = useState<BatchSummary[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const key = useRef('');
  const lock = useRef(false);
  async function loadHistory() {
    setHistory((await operator<{ batches: BatchSummary[] }>('/api/operator/batches')).batches);
  }
  useEffect(() => {
    void loadHistory().catch((e: Error) => setError(e.message));
  }, []);
  const duplicates = duplicateNames(preview ?? []);
  function invalidate() {
    setEditing(null);
    setPreview(null);
    setResult(null);
    setAllowDuplicates(false);
    key.current = '';
    setError('');
    setMessage('');
  }
  async function generate() {
    if (!preview || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    key.current ||= crypto.randomUUID();
    try {
      const batch = await operator<BatchResult>('/api/operator/batches', {
        requestKey: key.current,
        rows: preview,
        allowDuplicates,
      });
      setResult(batch);
      setMessage(`${batch.count} convites gerados. Os links estão salvos neste lote.`);
      await Promise.all([loadHistory(), onCreated()]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function copyLinks() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(
        result.rows
          .filter((row) => row.active)
          .map((row) => `${row.name}\t${row.inviteUrl}`)
          .join('\n')
      );
      setMessage('Nomes e links ativos copiados.');
    } catch {
      setError('Não foi possível copiar. Baixe o CSV ou selecione os links na tabela.');
    }
  }
  return (
    <section className={styles.panel}>
      <h2>Convites em lote.</h2>
      <p className="muted">
        Prepare até {MAX_BATCH_SIZE} convites por vez. Cada pessoa recebe um link próprio com seu
        nome. Área de atuação e assuntos serão respondidos por ela na Vila, após o pagamento.
      </p>
      {error && <Notice kind="error">{error}</Notice>}
      {message && <Notice kind="success">{message}</Notice>}
      {!result && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            setError('');
            setMessage('');
            try {
              const rows = parseBatch(text, locale, reason);
              if (!rows.length) throw new Error('Insira ao menos um nome.');
              setPreview(rows);
              setResult(null);
              key.current ||= crypto.randomUUID();
            } catch (e) {
              setPreview(null);
              setError((e as Error).message);
            }
          }}
        >
          <label className="field">
            Lista de participantes
            <textarea
              rows={7}
              required
              value={text}
              disabled={busy}
              onChange={(e) => {
                invalidate();
                setText(e.target.value);
              }}
              placeholder={'nome;telefone\nAna Silva;+351900000001\nBruno Costa;+258840000001'}
            />
          </label>
          <label className="field">
            Importar lista (.csv, .tsv ou .txt)
            <input
              type="file"
              accept=".csv,.tsv,.txt"
              disabled={busy}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                if (file.size > 300000) {
                  setError(
                    `Arquivo muito grande. Use até ${MAX_BATCH_SIZE} participantes por lote.`
                  );
                  return;
                }
                try {
                  const content = await file.text();
                  invalidate();
                  setText(content);
                } catch {
                  setError('Não foi possível ler o arquivo.');
                }
                e.target.value = '';
              }}
            />
          </label>
          <p className="muted">
            Aceita CSV com nome e telefone, ou uma lista de nomes. No CSV, use cabeçalho; telefone,
            idioma (pt, en ou fr) e mensagem são opcionais. Sem idioma na linha, vale o padrão
            abaixo. Informe o telefone com + e código do país. O número fica apenas na operação,
            associado ao link.
          </p>
          <p className="muted">
            Para personalizar pelo Instagram, importe também instagram, fonte_instagram,
            identidade_confirmada (sim) e observacao_instagram. Detalhes e variacao (V01–V10 ou
            auto) são opcionais. As mensagens preparadas acompanham o CSV de saída.
          </p>
          <label className="field">
            Idioma padrão do lote
            <select
              value={locale}
              disabled={busy}
              onChange={(e) => {
                invalidate();
                setLocale(e.target.value as Locale);
              }}
            >
              {locales.map((item) => (
                <option key={item} value={item}>
                  {localeNames[item]}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Mensagem padrão (opcional)
            <textarea
              maxLength={800}
              value={reason}
              disabled={busy}
              onChange={(e) => {
                invalidate();
                setReason(e.target.value);
              }}
            />
          </label>
          <button className="button secondary" disabled={busy}>
            Conferir lista
          </button>
        </form>
      )}
      {preview && !result && (
        <>
          <h3>Prévia · {preview.length} pessoas</h3>
          <div className={styles.tableScroll}>
            <table className={styles.batchTable}>
              <caption>Pessoas que receberão um convite</caption>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Idioma</th>
                  <th>Mensagem</th>
                </tr>
              </thead>
              <tbody>
                {preview.map((row, i) => (
                  <tr key={i}>
                    <td>{row.name}</td>
                    <td>{row.phone || 'Não informado'}</td>
                    <td>{localeNames[row.locale]}</td>
                    <td>
                      {row.outreach
                        ? `${row.outreach.variant} · ${row.outreach.instagram.observation}`
                        : row.reason || 'Apresentação da revista'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {duplicates.length > 0 && (
            <Notice>
              <p>Nomes repetidos: {duplicates.join(', ')}. Confira se são pessoas diferentes.</p>
              <label className="check">
                <input
                  type="checkbox"
                  checked={allowDuplicates}
                  disabled={busy}
                  onChange={(e) => {
                    setAllowDuplicates(e.target.checked);
                    key.current = '';
                  }}
                />
                Conferi: criar convites separados para os nomes repetidos.
              </label>
            </Notice>
          )}
          <button
            className="button"
            disabled={busy || (duplicates.length > 0 && !allowDuplicates)}
            onClick={() => void generate()}
          >
            {busy ? 'Gerando convites…' : `Gerar ${preview.length} convites`}
          </button>
        </>
      )}
      {result && (
        <div className={styles.batchResult}>
          <h3>Lote de {result.count} convites</h3>
          <p className="muted">
            Os links podem ser recuperados no histórico. Envie cada link apenas à pessoa indicada.
            Quando um link for substituído na participação, o anterior ficará sinalizado aqui.
          </p>
          <div className="actions">
            <button
              className="button secondary small"
              disabled={busy}
              onClick={() => {
                invalidate();
                setText('');
              }}
            >
              Preparar novo lote
            </button>
            <button className="button secondary small" onClick={() => void copyLinks()}>
              <Copy size={16} /> Copiar nomes e links
            </button>
            <a className="button small" href={`/api/operator/batches/${result.id}/csv`} download>
              <Download size={16} /> Baixar CSV
            </a>
          </div>
          <div className={styles.tableScroll}>
            <table className={styles.batchTable}>
              <caption>Links personalizados gerados</caption>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Idioma</th>
                  <th>Convite</th>
                  <th>Mensagem de WhatsApp</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.name}</td>
                    <td>{row.phone || 'Não informado'}</td>
                    <td>{localeNames[row.locale]}</td>
                    <td>
                      {row.active ? (
                        <a
                          href={`${row.inviteUrl}&preview=1`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Abrir convite de {row.name} <ArrowUpRight size={14} />
                        </a>
                      ) : (
                        <span>Link substituído · consulte a participação</span>
                      )}
                    </td>
                    <td>
                      <button className="button secondary small" onClick={() => setEditing(row.id)}>
                        {row.outreach
                          ? `${row.outreach.variant} · ${row.outreach.sentAt ? 'Enviada' : 'Conferir mensagem'}`
                          : 'Personalizar mensagem'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {editing && result.rows.find((row) => row.id === editing) && (
            <OutreachEditor
              key={editing}
              item={result.rows.find((row) => row.id === editing)!}
              onUpdated={async () => {
                setResult(await operator<BatchResult>(`/api/operator/batches/${result.id}`));
              }}
            />
          )}
        </div>
      )}
      <hr className="divider" />
      <h3>Lotes anteriores</h3>
      {history.length === 0 ? (
        <p className="muted">Os lotes criados aparecerão aqui.</p>
      ) : (
        <div className={styles.batchHistory}>
          {history.map((batch) => (
            <button
              key={batch.id}
              className="button secondary small"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError('');
                setMessage('');
                try {
                  setResult(await operator<BatchResult>(`/api/operator/batches/${batch.id}`));
                  setPreview(null);
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {batch.count} convites · {new Date(batch.createdAt).toLocaleString('pt-PT')} ·{' '}
              {batch.id.slice(0, 6)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
