'use client';
import { useEffect, useState } from 'react';
import { Brand, Notice, Loading } from './Shell';
import { operator } from '@/lib/api';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';

interface Link {
  label: string;
  href: string;
}
interface Demo {
  demo: boolean;
  invitations: Link[];
  waiting: Link;
  waitingArticle: Link;
  article: Link;
}
export function Validation() {
  const [data, setData] = useState<Demo | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    operator<Demo>('/api/operator/demo')
      .then(setData)
      .catch((value: Error) => setError(value.message));
  }, []);
  return (
    <>
      <header className="container" style={{ paddingBlock: 25 }}>
        <Brand />
      </header>
      <main className="container narrow" style={{ paddingTop: 64, paddingBottom: 80 }}>
        <div className="eyebrow">VERSÃO LOCAL PARA LEONARDO VALIDAR</div>
        <h1>Da carta à história que permanece.</h1>
        <p className="muted">
          Este roteiro usa apenas participantes e conteúdos fictícios. Não há cobrança, publicação
          externa ou mensagem ao Telegram.
        </p>
        {error && (
          <Notice kind="error">
            {error} Prepare os dados com <code>pnpm demo</code>.
          </Notice>
        )}
        {!data && !error && <Loading />}
        {data && (
          <>
            <h2 style={{ fontSize: 30 }}>1. Conheça a experiência</h2>
            <div
              className="grid"
              style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}
            >
              <a className="story-card" href="/">
                <h3>O site público</h3>
                <span className="text-link">
                  Abrir a revista <ArrowUpRight size={16} />
                </span>
              </a>
              {data.invitations.map((link) => (
                <a className="story-card" key={link.label} href={link.href}>
                  <h3>{link.label}</h3>
                  <span className="text-link">
                    Abrir envelope <ArrowUpRight size={16} />
                  </span>
                </a>
              ))}
            </div>
            <hr className="divider" />
            <h2 style={{ fontSize: 30 }}>2. Confira o pós-pagamento</h2>
            <div
              className="grid"
              style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))' }}
            >
              {[data.waiting, data.waitingArticle, data.article].map((link) => (
                <a className="story-card" key={link.label} href={link.href}>
                  <h3>{link.label}</h3>
                  <span className="text-link">
                    Conferir <ArrowUpRight size={16} />
                  </span>
                </a>
              ))}
            </div>
            <hr className="divider" />
            <h2 style={{ fontSize: 30 }}>3. Percorra a operação</h2>
            <p>
              Crie seu convite de ensaio, aceite uma condição e confirme o recebimento fictício no
              console. Abra um caso da Vila, receba os materiais de demonstração, prepare a matéria,
              aprove pelo link do participante e insira as traduções revisadas. Ao publicar, os PDFs
              são gerados e a URL de espera passa a mostrar a matéria.
            </p>
            <a className="button" href="/operacao/">
              Abrir console da equipe <ArrowUpRight size={17} />
            </a>
            <Notice>
              <CheckCircle2 size={17} /> Observe a seleção de idioma da matéria e do PDF. Navegador
              em português ou francês recebe a variante correspondente; sem correspondência, inglês.
            </Notice>
            <p className="muted">
              O cartão está disponível no convite com pagamento confirmado. A capa tem somente
              registro de interesse, sujeito à avaliação editorial. Arquivo e encerramento exigem
              conferência e ação humana.
            </p>
          </>
        )}
      </main>
    </>
  );
}
