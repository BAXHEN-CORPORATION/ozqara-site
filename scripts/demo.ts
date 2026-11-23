import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { Store, now } from '../server/store';
import { vila } from '../server/vila';
import { generatePdfs } from '../server/pdf';
import { locales } from '../src/domain/model';
import { sample } from '../tests/fixtures';

const root = path.resolve(process.env.OZQARA_DATA_DIR ?? 'private');
const base = `http://127.0.0.1:${process.env.PORT ?? 3100}`;
const store = new Store(root);
try {
  if (!store.settings().demo)
    throw new Error('A demonstração só pode ser preparada no modo de ensaio.');
  const manifest = path.join(root, 'demo-links.json');
  if (!existsSync(manifest)) {
    const invitations = locales.map((locale) => {
      const created = store.create({
        name: `Participante de demonstração (${locale.toUpperCase()})`,
        locale,
        area: 'Tecnologia',
        subjects: ['Tecnologia', 'Recomeços'],
      });
      return {
        label: `Convite ${locale.toUpperCase()}`,
        href: `${base}/convite/?c=${created.inviteToken}`,
      };
    });
    const waiting = store.create({ name: 'Ensaio de participação confirmada', locale: 'pt' });
    let view = store.invitation(waiting.inviteToken);
    for (const action of ['open', 'offer', 'accept'])
      view = store.inviteAction(waiting.inviteToken, action, view.revision);
    const waitingCase = store.confirmPayment(waiting.item.id, 'DEMONSTRACAO-SEM-TRANSFERENCIA');
    const published = store.create({
      name: 'Pessoa de demonstração · fictícia',
      locale: 'pt',
      area: 'Tecnologia',
      subjects: ['Tecnologia', 'Recomeços'],
    });
    view = store.invitation(published.inviteToken);
    for (const action of ['open', 'offer', 'accept'])
      view = store.inviteAction(published.inviteToken, action, view.revision);
    store.confirmPayment(published.item.id, 'DEMONSTRACAO-SEM-TRANSFERENCIA');
    const intake = await vila<{ id: string }>(root, 'create', {
      reference: published.item.id,
      name: published.item.name,
      locale: 'pt',
      demo: true,
    });
    store.mutate(published.item.id, 'demo', 'demo-vila-created', (item) => {
      item.vilaCaseId = intake.id;
      return { sandbox: true };
    });
    await vila(root, 'demo-capture', { id: intake.id });
    const exported = await vila<{ sha256: string; exportId: string }>(root, 'export', {
      id: intake.id,
    });
    await mkdir(path.join(root, 'receipts'), { recursive: true });
    await writeFile(
      path.join(root, 'receipts', `${published.item.id}.json`),
      JSON.stringify(exported)
    );
    store.mutate(published.item.id, 'demo', 'demo-materials-received', (item) => {
      item.received = true;
      item.receiptHash = exported.sha256;
      return { sandbox: true };
    });
    store.saveSource(published.item.id, sample.pt);
    store.approve(store.reviewLink(published.item.id), 1, 'approve', 'Ensaio fictício.');
    for (const locale of ['en', 'fr'] as const)
      store.translate(published.item.id, locale, sample[locale], true);
    store.mutate(published.item.id, 'demo', 'demo-permissions', (item) => {
      item.publicNameAllowed = true;
      item.profileAllowed = true;
      return { sandbox: true, evidence: 'Dados fictícios para validação local.' };
    });
    await generatePdfs(root, store.get(published.item.id), true);
    const final = store.mutate(published.item.id, 'demo', 'demo-publication', (item) => {
      item.publishedAt = now();
      return { sandbox: true };
    });
    await writeFile(
      manifest,
      JSON.stringify(
        {
          demo: true,
          invitations,
          waiting: {
            label: 'Convite com pagamento confirmado',
            href: `${base}/convite/?c=${waiting.inviteToken}`,
          },
          waitingArticle: {
            label: 'Link de espera antes dos materiais',
            href: `${base}/edicoes/edicao-01/${waitingCase.publicId}/`,
          },
          article: {
            label: 'Matéria demonstrativa publicada',
            href: `${base}/edicoes/edicao-01/${final.publicId}/`,
          },
        },
        null,
        2
      )
    );
  }
  await readFile(manifest, 'utf8');
  console.log(
    `Demonstração pronta. Nenhuma cobrança ou mensagem externa foi realizada.\nAbra ${base}/validacao/ após iniciar o servidor.`
  );
} finally {
  store.close();
}
