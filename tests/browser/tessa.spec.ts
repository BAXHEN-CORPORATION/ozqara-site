import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('Tessa is clearly disclosed, reachable and usable in three languages on desktop and mobile', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/tessa-valcour/?lang=pt');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Tessa\s*Valcour\./);
  await expect(page.locator('head title')).toHaveCount(1);
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'Tessa Valcour · Assistente virtual · OZQARA'
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/characters\/tessa-valcour\/social-v001\.png$/
  );
  await expect(
    page.getByText('ASSISTENTE VIRTUAL · REPRESENTAÇÃO GERADA POR IA', { exact: true })
  ).toBeVisible();
  const portrait = page.getByRole('img', { name: /Representação digital de Tessa/ });
  await expect(portrait).toBeVisible();
  await expect
    .poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  const asset = await page.request.get('/characters/tessa-valcour/portrait-v001.webp');
  expect(asset.status()).toBe(200);
  expect(asset.headers()['content-type']).toBe('image/webp');
  await expect(page.getByRole('link', { name: 'Falar com a equipe', exact: true })).toHaveAttribute(
    'href',
    'mailto:tessa@ozqara.com'
  );
  await page.locator('summary').filter({ hasText: 'Tessa é uma pessoa real?' }).click();
  await expect(
    page.getByText('Tessa é uma personagem e assistente virtual da marca.', { exact: false })
  ).toBeVisible();
  const accessibility = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(accessibility.violations).toEqual([]);
  await page.screenshot({ path: 'test-results/tessa-desktop.png', fullPage: true });
  for (const width of [320, 390, 768]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/tessa-mobile.png', fullPage: true });
  await page.getByRole('combobox', { name: 'Idioma do site', exact: true }).selectOption('en');
  await expect(
    page.getByText('VIRTUAL ASSISTANT · AI-GENERATED REPRESENTATION', { exact: true })
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByRole('combobox', { name: 'Site language', exact: true }).selectOption('fr');
  await expect(
    page.getByText('ASSISTANTE VIRTUELLE · REPRÉSENTATION GÉNÉRÉE PAR IA', { exact: true })
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page
    .getByRole('link', { name: 'Tessa Valcour · Assistante virtuelle', exact: true })
    .click();
  await expect(page.getByText('01 / QUI SOMMES-NOUS ?', { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test('Tessa remains identified as virtual when JavaScript is unavailable', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  try {
    await page.goto('/tessa-valcour/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Tessa\s*Valcour\./);
    await expect(
      page.getByText('VIRTUAL ASSISTANT · AI-GENERATED REPRESENTATION', { exact: true })
    ).toBeVisible();
    await page.locator('summary').filter({ hasText: 'Is Tessa a real person?' }).click();
    await expect(
      page.getByText('Tessa is a brand character and virtual assistant.', { exact: false })
    ).toBeVisible();
  } finally {
    await context.close();
  }
});
