import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { sample } from '../fixtures';

async function expectInvitationAtTop(page: Page) {
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
}

test('curiosity invitation can be prepared after confirmation without repeating Tessa', async ({
  page,
}) => {
  await page.goto('/operacao/');
  await page.getByRole('button', { name: 'Convites em lote', exact: true }).click();
  await page
    .getByLabel('Lista de participantes', { exact: true })
    .fill(
      'nome;telefone;instagram;fonte_instagram;identidade_confirmada;observacao_instagram;variacao;detalhe_instagram;gancho_curiosidade\nContato Curiosidade;+351900000013;https://www.instagram.com/exemplo_ficticio/;https://www.instagram.com/p/exemplo_ficticio/;sim;você criou uma escola de desenho;V13;Na sua publicação, você apresentou um projeto da escola.;Esse encontro entre criar e ensinar me deu uma ideia para você.'
    );
  await page.getByRole('button', { name: 'Conferir lista', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar 1 convites', exact: true }).click();
  await page.getByRole('button', { name: 'V13 · Conferir mensagem', exact: true }).click();
  const message = page.getByRole('textbox', {
    name: 'Mensagem de WhatsApp para Contato Curiosidade',
  });
  await expect(message).toHaveValue(/^Na sua publicação/);
  await expect(message).not.toHaveValue(/Tessa|Oi,|matéria|revista digital/);
  await expect(message).toHaveValue(/Criei esse convite especialmente para você:\nhttps?:/);
  await expect(
    page.getByText('Use depois da confirmação do contato no WhatsApp.', { exact: false })
  ).toBeVisible();
});

test('Instagram message preparation tracks a real invitation visit but excludes staff previews', async ({
  page,
  browser,
}) => {
  await page.goto('/operacao/');
  await page.getByRole('button', { name: 'Convites em lote', exact: true }).click();
  await page
    .getByLabel('Lista de participantes', { exact: true })
    .fill(
      'nome;telefone;instagram;fonte_instagram;identidade_confirmada;observacao_instagram;variacao;detalhe_instagram;pauta\nContato Instagram Fictício;+351900000002;https://www.instagram.com/exemplo_ficticio/;https://www.instagram.com/p/exemplo_ficticio/;sim;você criou um projeto de confeitaria;V12;Na sua publicação, você apresentou a abertura da confeitaria.;as escolhas por trás da marca'
    );
  await page.getByRole('button', { name: 'Conferir lista', exact: true }).click();
  await page.getByRole('button', { name: 'Gerar 1 convites', exact: true }).click();
  await page.getByRole('button', { name: 'V12 · Conferir mensagem', exact: true }).click();
  const draft = page.getByRole('textbox', {
    name: 'Mensagem de WhatsApp para Contato Instagram Fictício',
  });
  await expect(draft).toHaveValue(/e criei esse convite especialmente para você:/);
  await expect(draft).toHaveValue(/Eu sou a Tessa Valcour, da OZQARA, e criei/);
  const text = await draft.inputValue();
  await page.screenshot({ path: 'test-results/outreach-message-desktop.png', fullPage: true });
  const invitationUrl = text.split('\n').at(-1)!;
  const invitationApi = `/api/invitations/${new URL(invitationUrl).searchParams.get('c')}`;
  const originalInvitation = await (await page.request.get(invitationApi)).json();
  await page
    .getByLabel('Enviei esta mensagem para Contato Instagram Fictício', { exact: true })
    .check();
  await page.getByRole('button', { name: 'Confirmar envio realizado', exact: true }).click();
  await expect(
    page.getByText('Envio confirmado. A mensagem entrou na comparação das variações.', {
      exact: true,
    })
  ).toBeVisible();
  const previewHref = (await page
    .getByRole('link', { name: 'Prévia do convite', exact: true })
    .getAttribute('href'))!;
  const staffPage = await page.context().newPage();
  const previewHydrationErrors: string[] = [];
  staffPage.on('console', (message) => {
    if (
      message.type() === 'error' &&
      /hydration|didn't match|server rendered HTML/i.test(message.text())
    )
      previewHydrationErrors.push(message.text());
  });
  await staffPage.setViewportSize({ width: 390, height: 844 });
  await staffPage.goto(previewHref);
  await expect(staffPage.locator('head meta[property="og:title"]')).toHaveAttribute(
    'content',
    'Contato Instagram Fictício, este convite é para você.'
  );
  await expect(
    staffPage.getByRole('button', { name: 'Abrir meu convite', exact: true }).last()
  ).toBeVisible();
  await staffPage.getByRole('button', { name: 'Abrir meu convite', exact: true }).last().click();
  await expect(
    staffPage.getByRole('button', { name: 'Conhecer a revista', exact: true })
  ).toBeVisible();
  await expectInvitationAtTop(staffPage);
  await staffPage.getByRole('button', { name: 'Conhecer a revista', exact: true }).click();
  await expect(staffPage.getByRole('heading', { level: 1 })).toHaveText('O que significa OZQARA?');
  await expectInvitationAtTop(staffPage);
  await staffPage.getByRole('button', { name: 'Conhecer a participação', exact: true }).click();
  await expect(staffPage.getByText('€147', { exact: true })).toBeVisible();
  await expectInvitationAtTop(staffPage);
  await staffPage
    .getByRole('button', { name: 'Não consigo participar por esse valor', exact: true })
    .click();
  await expect(staffPage.getByText('€97', { exact: true })).toBeVisible();
  await expectInvitationAtTop(staffPage);
  await staffPage
    .getByRole('button', { name: 'Também tenho interesse em aparecer na capa', exact: true })
    .click();
  await expect.poll(() => staffPage.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await staffPage.getByRole('button', { name: 'Quero participar', exact: true }).click();
  await expect(staffPage.getByText(/Aceite simulado nesta prévia/)).toBeVisible();
  await expectInvitationAtTop(staffPage);
  expect(await (await page.request.get(invitationApi)).json()).toEqual(originalInvitation);
  expect(previewHydrationErrors).toEqual([]);
  await staffPage.reload();
  await expect(
    staffPage.getByRole('button', { name: 'Abrir meu convite', exact: true }).last()
  ).toBeVisible();
  await staffPage.close();
  await page.getByRole('button', { name: 'Resultados das mensagens', exact: true }).click();
  const row = page
    .getByRole('row')
    .filter({ hasText: 'V12 · Fato específico e proposta editorial' });
  await expect(row.getByRole('cell').nth(3)).toHaveText('0');
  await expect(row.getByRole('cell').nth(5)).toHaveText('0');
  const readerContext = await browser.newContext();
  const reader = await readerContext.newPage();
  await reader.goto(invitationUrl);
  await expect(
    reader.getByRole('button', { name: 'Abrir meu convite', exact: true }).last()
  ).toBeVisible();
  await reader.getByRole('button', { name: 'Abrir meu convite', exact: true }).last().click();
  await expect(
    reader.getByRole('button', { name: 'Conhecer a revista', exact: true })
  ).toBeVisible();
  await reader.getByRole('button', { name: 'Conhecer a revista', exact: true }).click();
  await expect(reader.getByRole('heading', { name: 'O que significa OZQARA?' })).toBeVisible();
  await reader.reload();
  await expect(reader.getByRole('heading', { name: 'O que significa OZQARA?' })).toBeVisible();
  await readerContext.close();
  await page.getByRole('button', { name: 'Atualizar resultados', exact: true }).click();
  await expect(row.getByRole('cell').nth(3)).toHaveText('1');
  await expect(row.getByRole('cell').nth(4)).toHaveText('100%');
  await expect(row.getByRole('cell').nth(5)).toHaveText('1');
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.screenshot({ path: 'test-results/outreach-results-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/outreach-results-mobile.png', fullPage: true });
});

test('batch console previews, exports and recovers personalized links without operator editorial fields', async ({
  page,
  browser,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/operacao/');
  await page.getByRole('button', { name: 'Convites em lote', exact: true }).click();
  await page.getByLabel('Importar lista (.csv, .tsv ou .txt)', { exact: true }).setInputFiles({
    name: 'contatos.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(
      '\uFEFFnome;telefone;idioma;mensagem\nAna Lote;+351900000001;pt;Que bom conhecer sua história.\nMarie Lote;+258840000001;fr;Votre parcours nous intéresse.',
      'utf8'
    ),
  });
  await expect(
    page.getByRole('textbox', { name: 'Lista de participantes', exact: true })
  ).toHaveValue(/Ana Lote/);
  await page.getByRole('button', { name: 'Conferir lista', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Prévia · 2 pessoas' })).toBeVisible();
  await expect(page.getByRole('cell', { name: '+351900000001', exact: true })).toBeVisible();
  await expect(page.getByLabel('Área de atuação', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Gerar 2 convites', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Lote de 2 convites' })).toBeVisible();
  const anaLink = (await page
    .getByRole('link', { name: 'Abrir convite de Ana Lote' })
    .getAttribute('href'))!;
  const marieLink = (await page
    .getByRole('link', { name: 'Abrir convite de Marie Lote' })
    .getAttribute('href'))!;
  expect(anaLink).not.toEqual(marieLink);
  const downloaded = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Baixar CSV', exact: true }).click();
  expect((await downloaded).suggestedFilename()).toMatch(/^ozqara-convites-.*\.csv$/);
  const a11y = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(a11y.violations).toEqual([]);
  await page.screenshot({ path: 'test-results/batch-desktop.png', fullPage: true });
  await page.reload();
  await page.getByRole('button', { name: 'Convites em lote', exact: true }).click();
  await page
    .getByRole('button', { name: /^2 convites ·/ })
    .first()
    .click();
  await expect(page.getByRole('link', { name: 'Abrir convite de Ana Lote' })).toHaveAttribute(
    'href',
    anaLink
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/batch-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const privateContext = await browser.newContext({ locale: 'fr-FR' });
  const invitation = await privateContext.newPage();
  await invitation.goto(marieLink);
  await expect(invitation.getByText('Marie Lote', { exact: true }).first()).toBeVisible();
  await expect(invitation.getByText('+258840000001', { exact: true })).toHaveCount(0);
  await privateContext.close();
  await page.getByRole('button', { name: 'Preparar novo lote', exact: true }).click();
  await page
    .getByLabel('Lista de participantes', { exact: true })
    .fill('Ana Repetida\nana repetida');
  await page.getByRole('button', { name: 'Conferir lista', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Gerar 2 convites', exact: true })).toBeDisabled();
  await page.getByLabel('Conferi: criar convites separados para os nomes repetidos.').check();
  await expect(page.getByRole('button', { name: 'Gerar 2 convites', exact: true })).toBeEnabled();
  expect(errors).toEqual([]);
});

test('public pages are usable on mobile, keyboard accessible and do not overflow', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?lang=pt');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Há força');
  await page.evaluate(() => document.fonts.ready);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      .toBe(true);
  }
  await page.screenshot({ path: 'test-results/home-desktop.png', fullPage: true });
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Abrir menu' }).click();
  await expect(page.getByRole('navigation', { name: 'Principal no celular' })).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Principal no celular' })
    .getByRole('link', { name: 'Edições', exact: true })
    .focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused();
  await page.screenshot({ path: 'test-results/home-mobile.png', fullPage: true });
  await page.goto('/edicoes/?lang=pt');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Histórias');
  await page
    .getByRole('searchbox', { name: 'Buscar pessoas e histórias' })
    .count()
    .then(async (count) => {
      if (!count)
        await expect(
          page.getByRole('textbox', { name: 'Buscar pessoas e histórias' })
        ).toBeVisible();
    });
  await page.goto('/privacidade/?lang=pt');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Privacidade');
  expect(errors).toEqual([]);
});

test('public interface follows browser language, falls back to English and preserves manual choices across pages', async ({
  browser,
}) => {
  for (const [browserLocale, locale, heading, issues, navigation, selector] of [
    ['pt-BR', 'pt', 'Há força', 'Edições', 'Principal', 'Idioma do site'],
    ['en-GB', 'en', 'There is strength', 'Issues', 'Main navigation', 'Site language'],
    ['fr-CA', 'fr', 'Il y a de la force', 'Numéros', 'Navigation principale', 'Langue du site'],
    ['es-ES', 'en', 'There is strength', 'Issues', 'Main navigation', 'Site language'],
  ] as const) {
    const context = await browser.newContext({ locale: browserLocale });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(heading);
    await expect(page.locator('html')).toHaveAttribute('lang', locale);
    await expect(page.getByRole('combobox', { name: selector })).toHaveValue(locale);
    const expectedTitle =
      locale === 'pt'
        ? 'OZQARA — Força que encontra voz.'
        : locale === 'fr'
          ? 'OZQARA — La force qui trouve sa voix.'
          : 'OZQARA — Strength that finds its voice.';
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
        .toBe(true);
    }
    await expect(page).toHaveTitle(expectedTitle);
    await expect(page.locator('head > title')).toHaveCount(1);
    if (locale === 'fr') {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.screenshot({ path: 'test-results/home-fr-mobile.png', fullPage: true });
      await page.setViewportSize({ width: 1440, height: 1000 });
      const accessibility = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(accessibility.violations).toEqual([]);
    }
    await page
      .getByRole('navigation', { name: navigation, exact: true })
      .getByRole('link', { name: issues, exact: true })
      .click();
    await expect(page).toHaveURL(new RegExp(`lang=${locale}`));
    await expect(page).toHaveTitle(expectedTitle);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      locale === 'pt'
        ? 'Histórias para ler.'
        : locale === 'fr'
          ? 'Des histoires à lire.'
          : 'Stories to read.'
    );
    await expect(
      page.getByText(
        locale === 'pt'
          ? /A primeira edição está aguardando revisão/
          : locale === 'fr'
            ? /Le premier numéro est en attente de relecture/
            : /The first issue is awaiting review/
      )
    ).toBeVisible();
    expect(errors).toEqual([]);
    await context.close();
  }
  const context = await browser.newContext({ locale: 'fr-FR' });
  const page = await context.newPage();
  await page.goto('/edicoes/?q=technologie#conecte-se');
  await page.getByRole('combobox', { name: 'Langue du site' }).selectOption('en');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Stories to read.');
  expect(new URL(page.url()).searchParams.get('q')).toBe('technologie');
  expect(new URL(page.url()).hash).toBe('#conecte-se');
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('There is strength');
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Site language' })).toHaveValue('en');
  await page.goto('/?lang=pt-BR');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Há força');
  await page.goto('/?lang=fr');
  await page.getByRole('combobox', { name: 'Langue du site' }).selectOption('fr');
  for (const [path, title] of [
    ['/edicoes/edicao-01/', 'Au-delà de ce que l’on voit.'],
    ['/assuntos/', 'Il y a des histoires qui se rencontrent.'],
    ['/pessoa/?id=inexistant', 'Profil indisponible'],
    ['/materia/', 'Chaque histoire a son adresse'],
    ['/privacidade/', 'Confidentialité et autorisations.'],
    ['/chemin-inexistant/', 'Il n’y a pas encore d’histoire à cette adresse.'],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  }
  await context.close();
});

test('complete local journey: private offer, payment, Vila, French approval and multilingual publication', async ({
  page,
  browser,
}) => {
  await page.goto('/operacao/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
  await page.getByRole('button', { name: 'Criar convite', exact: true }).click();
  await page.getByLabel('Nome da pessoa').fill('Camille — demonstração fictícia');
  await page.getByLabel('Idioma preferido').selectOption('fr');
  await expect(page.getByLabel('Área de atuação', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Criar convite', exact: true }).last().click();
  const invitationLink = page.getByRole('link', { name: 'Abrir convite', exact: true });
  await expect(invitationLink).toBeVisible();
  const participantUrl = new URL((await invitationLink.getAttribute('href'))!);
  participantUrl.searchParams.delete('preview');
  const inviteUrl = participantUrl.toString();
  const participant = await browser.newContext({
    locale: 'fr-FR',
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  });
  const invite = await participant.newPage();
  await invite.goto(inviteUrl);
  await invite.getByRole('button', { name: 'Ouvrir mon invitation', exact: true }).last().click();
  await expect(invite.getByRole('heading', { level: 1 })).toContainText(
    'Camille — demonstração fictícia'
  );
  await expectInvitationAtTop(invite);
  await invite.getByRole('button', { name: 'Découvrir OZQARA' }).click();
  await expect(invite.getByRole('heading', { level: 1 })).toHaveText('Que signifie OZQARA ?');
  await expectInvitationAtTop(invite);
  await expect(invite.getByText('€147', { exact: true })).toHaveCount(0);
  await expect(invite.getByRole('term').filter({ hasText: 'OZ' })).toBeVisible();
  await expect(invite.getByText('Force', { exact: true })).toBeVisible();
  await expect(invite.getByText('Appeler · élever la voix', { exact: true })).toBeVisible();
  await expect(
    invite.getByRole('heading', {
      name: 'Une revue pour les histoires qui méritent de rester.',
      exact: true,
    })
  ).toBeVisible();
  await invite.reload();
  await expect(invite.getByRole('heading', { level: 1 })).toHaveText('Que signifie OZQARA ?');
  const introAccessibility = await new AxeBuilder({ page: invite })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(introAccessibility.violations).toEqual([]);
  await invite.screenshot({ path: 'test-results/invitation-about-mobile.png', fullPage: true });
  await invite.getByRole('button', { name: 'Découvrir la participation' }).click();
  await expect(invite.getByText('€147', { exact: true })).toBeVisible();
  await expectInvitationAtTop(invite);
  await expect(invite.getByText('€97', { exact: true })).toHaveCount(0);
  await expect(invite.getByText('€47', { exact: true })).toHaveCount(0);
  await invite.getByRole('button', { name: 'Je ne peux pas participer à ce montant' }).click();
  await expect(invite.getByText('€97', { exact: true })).toBeVisible();
  await expectInvitationAtTop(invite);
  await invite.getByRole('button', { name: 'Je souhaite participer', exact: true }).click();
  await expect(invite.getByRole('heading', { level: 1 })).toContainText('conversation');
  await expectInvitationAtTop(invite);
  await invite.screenshot({ path: 'test-results/invitation-mobile.png', fullPage: true });
  await invite.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  );
  await expect.poll(() => invite.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Atualizar registros' }).click();
  await page.getByLabel('Referência do recebimento conferido').fill('ENSAIO-E2E-SEM-PAGAMENTO');
  await page.getByLabel('Conferi o recebimento na conta.', { exact: false }).check();
  await page.getByRole('button', { name: 'Confirmar recebimento', exact: true }).click();
  await expect(invite.getByRole('heading', { level: 1 })).toContainText('confirmée');
  await expectInvitationAtTop(invite);
  const storyLink = (await invite
    .getByRole('link', { name: 'Le lien de mon article' })
    .getAttribute('href'))!;
  const reading = await participant.newPage();
  await reading.goto(storyLink);
  await expect(reading.getByRole('heading', { level: 1 })).toContainText('prend forme');
  await page.getByRole('button', { name: 'Materiais da Vila', exact: false }).click();
  await page.getByRole('button', { name: 'Criar caso isolado na Vila' }).click();
  await page.getByRole('button', { name: 'Receber materiais fictícios da Vila' }).click();
  await expect(
    page.getByText('F02 recebido com integridade conferida.', { exact: false })
  ).toBeVisible();
  await page.getByRole('button', { name: 'Redação e aprovação', exact: false }).click();
  await expect(page.getByText('Perfil respondido pelo participante na Vila')).toBeVisible();
  await expect(page.getByText('Área de atuação: Technologie', { exact: true })).toBeVisible();
  await page.getByLabel('Título', { exact: true }).fill(sample.fr.title);
  await page.getByLabel('Resumo público').fill(sample.fr.summary);
  await page.getByLabel('Texto completo para o PDF').fill(sample.fr.body);
  await page.getByLabel('Legenda e créditos').fill(sample.fr.caption);
  await page.getByRole('button', { name: 'Salvar versão da matéria' }).click();
  await page.getByRole('button', { name: 'Gerar link de revisão' }).click();
  const reviewUrl = (await page
    .getByRole('link', { name: 'Abrir revisão no idioma da pessoa' })
    .getAttribute('href'))!;
  const review = await participant.newPage();
  await review.goto(reviewUrl);
  await expect(review.locator('html')).toHaveAttribute('lang', 'fr');
  await review.getByLabel('J’ai lu le texte et j’approuve cette version.').check();
  await review
    .getByRole('button', { name: 'J’approuve cette version de l’article', exact: true })
    .click();
  await expect(
    review.getByText('Cette version a été approuvée.', { exact: false }).first()
  ).toBeVisible();
  await page.getByRole('button', { name: 'Atualizar registros' }).click();
  await page.getByRole('button', { name: 'Traduções', exact: false }).click();
  for (const locale of ['pt', 'en'] as const) {
    const form = page.locator(`form[lang="${locale}"]`);
    await form.getByLabel('Título', { exact: true }).fill(sample[locale].title);
    await form.getByLabel('Resumo público').fill(sample[locale].summary);
    await form.getByLabel('Texto completo para o PDF').fill(sample[locale].body);
    await form.getByLabel('Legenda e créditos').fill(sample[locale].caption);
    await form.getByRole('checkbox').check();
    await form.getByRole('button', { name: `Salvar ${locale.toUpperCase()}` }).click();
  }
  await page.getByRole('button', { name: 'Publicação e arquivo', exact: false }).click();
  await page.getByLabel('A publicação do nome na matéria está autorizada.').check();
  await page.getByLabel('Há autorização específica para perfil no Conecte-se.').check();
  await page
    .getByLabel('Referência da autorização e conferência')
    .fill('Ensaio fictício. Autorização de demonstração para publicação local e perfil.');
  await page.getByRole('button', { name: 'Registrar autorizações' }).click();
  await page
    .getByRole('button', { name: 'Gerar PDFs e publicar localmente', exact: false })
    .click();
  await expect(
    page.getByRole('link', { name: 'Ver matéria publicada', exact: false })
  ).toBeVisible();
  await reading.reload();
  await expect(reading.getByRole('heading', { level: 1 })).toHaveText(sample.fr.title);
  await expect(reading).toHaveTitle(`${sample.fr.title} · OZQARA`);
  await expect(reading.locator('html')).toHaveAttribute('lang', 'fr');
  await expect(reading.getByRole('link', { name: 'Lire l’article en PDF' })).toHaveAttribute(
    'href',
    /lang=fr/
  );
  await reading.getByRole('button', { name: 'English', exact: true }).click();
  await expect(reading.getByRole('heading', { level: 1 })).toHaveText(sample.en.title);
  await expect(reading).toHaveTitle(`${sample.en.title} · OZQARA`);
  await expect(reading.getByRole('link', { name: 'Read the article PDF' })).toHaveAttribute(
    'href',
    /lang=en/
  );
  await invite.reload();
  await expect(invite.getByRole('heading', { level: 1 })).toContainText('confirmée');
  await expect(invite.locator('html')).toHaveAttribute('lang', 'fr');
  const a11y = await new AxeBuilder({ page: reading })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(a11y.violations).toEqual([]);
  const fallback = await browser.newContext({ locale: 'es-ES' });
  const spanish = await fallback.newPage();
  await spanish.goto(storyLink);
  await expect(spanish.getByRole('heading', { level: 1 })).toHaveText(sample.en.title);
  await expect(spanish.locator('html')).toHaveAttribute('lang', 'en');
  const withoutScripts = await browser.newContext({ javaScriptEnabled: false, locale: 'fr-FR' });
  const plainReading = await withoutScripts.newPage();
  await plainReading.goto(storyLink + '?lang=fr');
  await expect(plainReading.getByText(sample.fr.summary, { exact: true })).toBeVisible();
  await expect(
    plainReading.getByRole('link', { name: 'Lire le PDF', exact: true })
  ).toHaveAttribute('href', /lang=fr/);
  await withoutScripts.close();
  await reading.screenshot({ path: 'test-results/article-mobile.png', fullPage: true });
  await page.screenshot({ path: 'test-results/operator-desktop.png', fullPage: true });
  await page.goto('/edicoes/?q=computação#conecte-se');
  await expect(page.locator('.story-card').first()).toBeVisible();
  await fallback.close();
  await participant.close();
});
