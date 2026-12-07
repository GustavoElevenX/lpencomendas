import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const origin = 'http://127.0.0.1:3100';
const headers = { origin };
const eventDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(
  new Date(Date.now() + 10 * 86400000),
);
let orderCode = '';

test.beforeEach(async ({ page }) => {
  // Validate the integration without sending automated test visits to Meta.
  await page.route('https://connect.facebook.net/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/javascript',
      body: '/* Meta SDK intercepted for automated tests. */',
    }),
  );
  await page.route('https://www.facebook.com/**', (route) => route.abort());
});
test.beforeAll(async ({ request }) => {
  expect(
    (
      await request.post('/api/admin/login', {
        headers,
        data: { email: '', password: 'E2E-Only-Password-2026!' },
      })
    ).ok(),
  ).toBeTruthy();
  const d = await (await request.get('/api/admin')).json();
  d.settings.pricingApproved = true;
  d.settings.whatsapp = '5598985230503';
  d.settings.stores = d.settings.stores.map((s: any) => ({ ...s, approved: true }));
  expect(
    (
      await request.post('/api/admin', {
        headers,
        data: { action: 'settings', settings: d.settings },
      })
    ).ok(),
  ).toBeTruthy();
});
test('campanha desktop/mobile, calculadora, catálogo e privacidade de preços', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/campanha-completa');
  await expect(page).toHaveTitle(/Dezembro Mix/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Grandes momentos merecem grandes sabores.',
  );
  await page.getByRole('button', { name: 'Só essenciais' }).click();
  await expect(page.locator('body')).not.toContainText('R$');
  await expect(page.locator('body')).not.toContainText('Entrega ou retirada');
  await expect(page.locator('body')).toContainText('Retirada nas unidades');
  await page.locator('#calculadora input').fill('37');
  await expect(page.locator('.calc-result')).toContainText('14,8 L');
  await page.getByRole('button', { name: 'Conhecer os 16 sabores' }).click();
  await expect(page.locator('#sabores a[href^="/encomenda?product="]')).toHaveCount(16);
  await page.evaluate(async () => {
    await document.fonts.ready;
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo(0, 0);
  });
  const directory = join(tmpdir(), 'dezembro-mix-qa');
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: join(directory, 'desktop.png'), fullPage: true });
  await page.screenshot({ path: join(directory, 'desktop-viewport.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/campanha-completa');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Grandes momentos merecem grandes sabores.',
  );
  await expect(page.locator('.hero-actions .button')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  const cta = await page.locator('.hero-actions .button').boundingBox();
  expect(cta!.x + cta!.width).toBeLessThanOrEqual(370);
  await page.screenshot({ path: join(directory, 'mobile.png'), fullPage: true });
  await page.screenshot({ path: join(directory, 'mobile-viewport.png') });
  expect(errors).toEqual([]);
});
test('API anônima não expõe preços, clientes ou orçamentos e bloqueia origem externa', async ({
  playwright,
}) => {
  const request = await playwright.request.newContext({ baseURL: origin });
  const catalog = await (await request.get('/api/catalog')).json();
  expect(catalog.catalog.products).toHaveLength(16);
  expect(catalog.catalog.skus).toHaveLength(71);
  expect(JSON.stringify(catalog)).not.toMatch(/priceCents|basisPoints|feeCents|17203|94848/);
  expect((await request.get('/api/admin')).status()).toBe(401);
  expect((await request.get('/api/admin/export')).status()).toBe(401);
  expect((await request.get('/api/orders')).status()).toBe(405);
  expect(
    (
      await request.post('/api/recommend', {
        headers: { origin: 'https://evil.example' },
        data: { guests: 35 },
      })
    ).status(),
  ).toBe(403);
  expect(
    (
      await request.post('/api/orders/whatsapp', { headers, data: { receipt: 'tampered' } })
    ).status(),
  ).toBe(401);
  const recommendation = await (
    await request.post('/api/recommend', { headers, data: { guests: 35 } })
  ).json();
  expect(recommendation.volumeMl).toBe(14000);
  expect(recommendation.packageId).toBeNull();
  expect(JSON.stringify(recommendation)).not.toMatch(/price|Cents/);
  await request.dispose();
});
test('fluxo completo PF: recomendação, agendamento, privacidade e salvamento', async ({ page }) => {
  const errors: string[] = [];
  // Intercept the handoff so no request or test message reaches WhatsApp.
  await page.route('https://wa.me/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<p>WhatsApp interceptado no teste.</p>',
    }),
  );
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/encomenda?guests=35');
  await page.getByRole('button', { name: 'Só essenciais' }).click();
  await page.getByRole('button', { name: 'Encontro entre amigos', exact: true }).click();
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await expect(page.getByLabel('Quantidade de convidados')).toHaveValue('35');
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Encontrar minha combinação' })
    .click();
  await expect(page.locator('.summary-volume')).toContainText('14 L');
  await expect(page.locator('.cart-items .cart-line')).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'builder.png'), fullPage: true });
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'builder-viewport.png') });
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Receber por entrega' })).toHaveCount(0);
  await expect(page.getByLabel('Rua', { exact: true })).toHaveCount(0);
  await page.getByLabel('Data solicitada').fill(eventDate);
  await page.getByLabel('Horário solicitado').fill('16:00');
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await expect(page.getByRole('region', { name: 'Agendamento' }).getByRole('alert')).toContainText(
    'Selecione uma unidade',
  );
  await page.getByLabel('Unidade para retirada').selectOption('calhau');
  await expect(
    page.getByText('Golden Shopping, Subsolo Aquário 2.', { exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'pickup-desktop.png') });
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await page.getByLabel('Seu nome').fill('Cliente Teste E2E');
  await page.getByLabel('WhatsApp com DDD').fill('98999999999');
  const storage = await page.evaluate(() => JSON.stringify(localStorage));
  expect(storage).not.toContain('98999999999');
  expect(storage).not.toContain('Cliente Teste E2E');
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await expect(page.locator('body')).not.toContainText('R$');
  await page.getByRole('radio', { name: 'Pix', exact: true }).check();
  await page.getByRole('checkbox').check();
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'whatsapp-review-desktop.png') });
  const saved = page.waitForResponse(
    (r) => r.url().endsWith('/api/orders') && r.request().method() === 'POST',
  );
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Salvar e abrir WhatsApp' })
    .click();
  const savedResponse = await saved;
  const result = await savedResponse.json();
  const rejected = await page.request.post('/api/orders', {
    headers,
    data: {
      ...savedResponse.request().postDataJSON(),
      idempotencyKey: crypto.randomUUID(),
      schedule: {
        ...savedResponse.request().postDataJSON().schedule,
        mode: 'delivery',
        street: 'Rua de Teste',
        number: '1',
        district: 'Cohama',
      },
    },
  });
  expect(rejected.status()).toBe(400);
  orderCode = result.code;
  expect(orderCode).toMatch(/^DMX-\d{6}$/);
  expect(result.whatsappUrl).toContain('https://wa.me/5598985230503');
  expect(result.message).not.toMatch(/R\$|priceCents/);
  await page.waitForURL((url) => url.hostname === 'wa.me');
  const destination = new URL(page.url());
  expect(destination.pathname).toBe('/5598985230503');
  expect(destination.searchParams.get('text')).toBe(result.message);
  for (const value of [
    orderCode,
    'Cliente Teste E2E',
    '98999999999',
    'Encontro entre amigos',
    '35 pessoas',
    'Volume total: 14 L',
    'Total de embalagens: 4',
    'Horário: 16:00',
    'Modalidade: Retirada',
    'Unidade: Golden',
    'Forma de pagamento: Pix',
    'pagar 50% do valor total',
    'Endereço da unidade: Golden Shopping, Subsolo Aquário 2.',
  ])
    expect(result.message).toContain(value);
  expect(errors).toEqual([]);
});
test('carrinho recupera sabores, montagem manual admite apenas 200 ml e PJ', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/encomenda?manual=1&type=pj');
  await page.getByRole('button', { name: 'Só essenciais' }).click();
  await page.getByRole('button', { name: 'Confraternização empresarial', exact: true }).click();
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await page.getByRole('button', { name: 'Prefiro montar manualmente, sem calculadora' }).click();
  await page.getByLabel('Embalagem de Acerola', { exact: true }).selectOption('200');
  await page.getByLabel('Açúcar de Acerola', { exact: true }).selectOption('without');
  await page.getByRole('button', { name: 'Adicionar Acerola à encomenda', exact: true }).click();
  await expect(page.locator('.mobile-order-bar')).toContainText('0,2 L');
  await page.getByLabel('Açúcar de Acerola', { exact: true }).selectOption('with');
  await page.getByRole('button', { name: 'Adicionar Acerola à encomenda', exact: true }).click();
  await expect(page.locator('.cart-items .cart-line')).toHaveCount(2);
  await page.reload();
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await page.getByRole('button', { name: 'Prefiro montar manualmente, sem calculadora' }).click();
  await expect(page.locator('.cart-items')).toContainText('Acerola');
  await expect(page.locator('.cart-items')).toContainText('200 ml');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Receber por entrega' })).toHaveCount(0);
  await page.getByLabel('Data solicitada').fill(eventDate);
  await page.getByLabel('Horário solicitado').fill('15:00');
  await page.getByLabel('Unidade para retirada').selectOption('cohama');
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'pickup-mobile.png') });
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await expect(page.getByLabel('Nome da empresa')).toBeVisible();
  await expect(page.getByLabel('Nome do responsável')).toBeVisible();
  await expect(page.getByLabel('CPF', { exact: true })).toHaveCount(0);
  await page.getByLabel('Nome da empresa').fill('Empresa Teste E2E');
  await page.getByLabel('Nome do responsável').fill('Responsável Teste E2E');
  await page.getByLabel('WhatsApp com DDD').fill('98988887777');
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true })
    .click();
  await page.getByRole('radio', { name: 'Cartão', exact: true }).check();
  await page.getByRole('checkbox').check();
  const mobileFinalize = page
    .locator('.mobile-order-bar')
    .getByRole('button', { name: 'Salvar e abrir WhatsApp', exact: true });
  await expect(mobileFinalize).toBeVisible();
  const finalizeBounds = await mobileFinalize.boundingBox();
  expect(finalizeBounds!.x + finalizeBounds!.width).toBeLessThanOrEqual(390);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'whatsapp-review-mobile.png') });
  await page.route('https://wa.me/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<p>WhatsApp interceptado no teste.</p>',
    }),
  );
  await page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Salvar e abrir WhatsApp', exact: true })
    .click();
  await page.waitForURL((url) => url.hostname === 'wa.me');
  const destination = new URL(page.url());
  expect(destination.pathname).toBe('/5598985230503');
  const message = destination.searchParams.get('text')!;
  for (const value of [
    'Empresa Teste E2E',
    'Responsável Teste E2E',
    '98988887777',
    '1x Acerola — 200 ml',
    'Modalidade: Retirada',
    'Unidade: Cohama',
    'Forma de pagamento: Cartão',
    'Sem açúcar',
    'Com açúcar',
    'pagar 50% do valor total',
    'Horário: 15:00',
  ])
    expect(message).toContain(value);
});
test('admin: autenticar, localizar orçamento, confirmar venda e exportar produção', async ({
  page,
}) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel('Senha', { exact: true }).fill('E2E-Only-Password-2026!');
  const loginResponse = page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/admin/login') && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Entrar na central' }).click();
  expect((await loginResponse).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'Visão geral', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Encomendas', exact: true }).click();
  await page.getByLabel('Buscar código, cliente, empresa ou telefone').fill(orderCode);
  await page.getByRole('button', { name: 'Abrir', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Cliente Teste E2E');
  await expect(page.getByRole('dialog')).toContainText('Forma de pagamento escolhida');
  await expect(page.getByRole('dialog')).toContainText('Pix');
  await page.getByLabel('Valor final ajustado pela equipe (R$)').fill('250.00');
  await page.getByLabel('Validar este snapshot de orçamento para a campanha atual.').check();
  await page.getByLabel('Status comercial').selectOption('Confirmado');
  await page.getByRole('button', { name: 'Salvar atendimento' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('table')).toContainText('Confirmado');
  await page.getByRole('button', { name: 'Planejamento de produção' }).click();
  await page.getByLabel('Data de entrega ou retirada').fill(eventDate);
  await expect(page.locator('table')).toContainText('Laranja');
  await expect(page.locator('main')).toContainText('14 L');
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Mapa de produção CSV' }).click();
  expect((await download).suggestedFilename()).toBe(`producao-${eventDate}.csv`);
  await page.getByRole('button', { name: 'Visão geral', exact: true }).click();
  await page.screenshot({ path: join(tmpdir(), 'dezembro-mix-qa', 'admin.png'), fullPage: true });
});
test('analytics: consentimento, dados mínimos e eventos de venda não falsificáveis', async ({
  page,
  playwright,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Permitir métricas' }).click();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mix-visitor'))).toBeTruthy();
  const request = await playwright.request.newContext({ baseURL: origin });
  const base = {
    id: crypto.randomUUID(),
    name: 'page_view',
    visitorId: crypto.randomUUID(),
    sessionId: crypto.randomUUID(),
    attribution: {},
    data: {},
  };
  expect(
    (
      await request.post('/api/events', { headers, data: { ...base, name: 'order_confirmed' } })
    ).status(),
  ).toBe(400);
  expect(
    (
      await request.post('/api/events', {
        headers,
        data: { ...base, data: { phone: '98999999999' } },
      })
    ).status(),
  ).toBe(400);
  expect((await request.post('/api/events', { headers, data: base })).ok()).toBeTruthy();
  expect((await request.post('/api/events', { headers, data: base })).ok()).toBeTruthy();
  await request.dispose();
});

test('Pixel da Meta autorizado: PageView único, consentimento e revogação', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#mix-meta')).toHaveCount(0);
  expect(await page.evaluate(() => typeof window.fbq)).toBe('undefined');
  await page.getByRole('button', { name: 'Só essenciais' }).click();
  await expect(page.locator('#mix-meta')).toHaveCount(0);
  await page.getByRole('button', { name: 'Preferências de privacidade' }).click();
  await page.getByRole('button', { name: 'Permitir métricas' }).click();
  await expect(page.locator('#mix-meta')).toHaveCount(1);
  await expect(page.locator('#mix-meta')).toHaveAttribute(
    'src',
    'https://connect.facebook.net/en_US/fbevents.js',
  );
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window.fbq?.queue || []).filter(
            (call) => Array.isArray(call) && call[0] === 'init' && call[1] === '2113681579272819',
          ).length,
      ),
    )
    .toBe(1);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (window.fbq?.queue || []).filter(
            (call) => Array.isArray(call) && call[0] === 'track' && call[1] === 'PageView',
          ).length,
      ),
    )
    .toBe(1);
  expect(
    await page.evaluate(() => window._fbq === window.fbq && window.fbq?.push === window.fbq),
  ).toBeTruthy();
  await page.getByRole('button', { name: 'Preferências de privacidade' }).click();
  await page.getByRole('button', { name: 'Permitir métricas' }).click();
  await expect(page.locator('#mix-meta')).toHaveCount(1);
  const commands = await page.evaluate(() => window.fbq?.queue || []);
  expect(commands.filter((call) => Array.isArray(call) && call[0] === 'init')).toHaveLength(1);
  expect(
    commands.filter((call) => Array.isArray(call) && call[0] === 'track' && call[1] === 'PageView'),
  ).toHaveLength(1);
  await page.getByRole('button', { name: 'Preferências de privacidade' }).click();
  await page.getByRole('button', { name: 'Só essenciais' }).click();
  expect(await page.evaluate(() => localStorage.getItem('mix-visitor'))).toBeNull();
  expect(
    await page.evaluate(() =>
      (window.fbq?.queue || []).some(
        (call) => Array.isArray(call) && call[0] === 'consent' && call[1] === 'revoke',
      ),
    ),
  ).toBeTruthy();
});

test('LP curta: seleção imediata, pacotes, sugestão e retirada até o WhatsApp no celular', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.route('https://wa.me/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/html',
      body: '<p>WhatsApp interceptado no teste.</p>',
    }),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pacotes prontos');
  await page.getByRole('button', { name: 'Só essenciais' }).click();
  await expect(page.locator('.quick-package')).toHaveCount(4);
  await expect(page.locator('.quick-flavor')).toHaveCount(0);
  await expect(page.getByLabel('Para quantas pessoas?')).toHaveCount(0);
  const package25 = page
    .locator('.quick-package')
    .filter({ has: page.getByRole('heading', { name: '25 pessoas', exact: true }) });
  const firstPackageButton = package25.getByRole('button', { name: 'Escolher pacote' });
  const firstPackageBounds = await firstPackageButton.boundingBox();
  expect(firstPackageBounds!.y + firstPackageBounds!.height).toBeLessThan(1000);
  const packageDirectory = join(tmpdir(), 'dezembro-mix-qa');
  await page.screenshot({
    path: join(packageDirectory, 'packages-first-desktop.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  const mobilePackageBounds = await firstPackageButton.boundingBox();
  expect(mobilePackageBounds!.y + mobilePackageBounds!.height).toBeLessThan(844);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  await page.screenshot({
    path: join(packageDirectory, 'packages-first-mobile.png'),
    fullPage: true,
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await firstPackageButton.click();
  const summary = page.getByRole('complementary', { name: 'Seu pedido', exact: true });
  await expect(summary.locator('.quick-total')).toContainText('10 L');
  await summary
    .getByRole('group', { name: 'Opção de açúcar de Laranja 5 L', exact: true })
    .getByRole('radio', { name: 'Sem açúcar', exact: true })
    .click();
  const sugarGroup = () => summary.getByRole('group', { name: /Opção de açúcar de Laranja/ });
  await expect(sugarGroup().getByRole('radio', { name: 'Sem açúcar', exact: true })).toBeChecked();
  await sugarGroup().getByRole('radio', { name: 'Sem açúcar', exact: true }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect(sugarGroup().getByRole('radio', { name: 'Com açúcar', exact: true })).toBeChecked();
  await expect(sugarGroup().getByRole('radio', { name: 'Com açúcar', exact: true })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(sugarGroup().getByRole('radio', { name: 'Sem açúcar', exact: true })).toBeChecked();
  await summary.getByRole('button', { name: 'Continuar pedido' }).click();
  await expect(page).toHaveURL(/encomenda\?rapido=1/);
  await expect(page.locator('.summary-volume')).toContainText('10 L');
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('mix-cart-v1')!).packageId),
  ).toBe('p25');
  await page.getByRole('link', { name: 'Editar sucos', exact: true }).click();
  await expect(summary.locator('.quick-total')).toContainText('10 L');
  while (await summary.getByRole('button', { name: /^Remover / }).count())
    await summary
      .getByRole('button', { name: /^Remover / })
      .first()
      .click();
  await page.getByRole('button', { name: 'Combos personalizados', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Para quantas pessoas vamos preparar?' }),
  ).toBeVisible();
  await page.getByLabel('Para quantas pessoas?').fill('35');
  await expect(page.locator('.quick-guest-input')).toContainText('14 L');
  await page.getByRole('button', { name: 'Já sei o que quero: escolher sabores' }).click();
  await expect(summary).toHaveCount(0);
  const laranja = page
    .locator('.quick-flavor')
    .filter({ has: page.getByRole('heading', { name: 'Laranja', exact: true }) });
  const firstChoice = await laranja
    .getByRole('button', { name: 'Adicionar Laranja', exact: true })
    .boundingBox();
  expect(firstChoice!.y + firstChoice!.height).toBeLessThan(1000);
  await laranja.getByLabel('Embalagem de Laranja').selectOption('1000');
  await expect(
    laranja.getByRole('button', { name: 'Adicionar Laranja', exact: true }),
  ).toBeDisabled();
  const laranjaSugar = laranja.getByRole('group', { name: 'Açúcar de Laranja', exact: true });
  await expect(laranjaSugar.getByRole('radio')).toHaveCount(2);
  await expect(laranja.getByRole('button', { name: 'Adicionar Laranja', exact: true })).toHaveText(
    'Escolha o açúcar',
  );
  await laranjaSugar.getByRole('radio', { name: 'Com açúcar', exact: true }).check();
  await expect(laranjaSugar.getByRole('radio', { name: 'Com açúcar', exact: true })).toBeChecked();
  await laranja.getByRole('button', { name: 'Adicionar Laranja', exact: true }).click();
  await laranja.getByRole('button', { name: 'Aumentar Laranja', exact: true }).click();
  await expect(summary.locator('.quick-total')).toContainText('2 L');
  await laranjaSugar.getByRole('radio', { name: 'Sem açúcar', exact: true }).focus();
  await page.keyboard.press('Space');
  await expect(laranjaSugar.getByRole('radio', { name: 'Sem açúcar', exact: true })).toBeChecked();
  await laranja.getByRole('button', { name: 'Adicionar Laranja', exact: true }).click();
  await expect(summary.locator('.cart-line')).toHaveCount(2);
  await expect(summary).toContainText('Com açúcar');
  await expect(summary).toContainText('Sem açúcar');
  await summary.getByRole('button', { name: 'Remover Laranja sem açúcar', exact: true }).click();
  await expect(summary.locator('.quick-total')).toContainText('2 L');
  await page.reload();
  await expect(summary.locator('.quick-total')).toContainText('2 L');
  await expect(summary).toContainText('Com açúcar');
  await page.getByRole('button', { name: 'Combos personalizados', exact: true }).click();
  await page.getByRole('button', { name: 'Já sei o que quero: escolher sabores' }).click();
  await page.getByRole('button', { name: 'Ver todos os 16 sabores' }).click();
  await expect(page.locator('.quick-flavor')).toHaveCount(16);
  await page.getByLabel('Buscar sabor').fill('sabor inexistente');
  await expect(page.getByText('Não encontramos esse sabor. Tente outro nome.')).toBeVisible();
  await page.getByLabel('Buscar sabor').fill('acerola');
  await expect(page.locator('.quick-flavor')).toHaveCount(1);
  await page.getByLabel('Buscar sabor').fill('');
  await page.getByRole('button', { name: 'Mostrar menos sabores' }).click();
  const directory = join(tmpdir(), 'dezembro-mix-qa');
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo(0, 0);
  });
  await page.screenshot({ path: join(directory, 'quick-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Pacotes prontos', exact: true }).click();
  await page
    .locator('.quick-package')
    .filter({ has: page.getByRole('heading', { name: '25 pessoas', exact: true }) })
    .getByRole('button', { name: 'Escolher pacote' })
    .click();
  await expect(summary.locator('.quick-total')).toContainText('10 L');
  await page.getByRole('button', { name: 'Combos personalizados', exact: true }).click();
  await page.getByLabel('Para quantas pessoas?').fill('35');
  await page.getByRole('button', { name: 'Sugerir combinação' }).click();
  await expect(summary.locator('.quick-total')).toContainText('14 L');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBeTruthy();
  const mobileButton = page
    .locator('.quick-mobile-bar')
    .getByRole('button', { name: 'Continuar pedido' });
  await expect(mobileButton).toBeVisible();
  const mobileBounds = await mobileButton.boundingBox();
  expect(mobileBounds!.x + mobileBounds!.width).toBeLessThanOrEqual(390);
  await page.screenshot({ path: join(directory, 'quick-mobile.png'), fullPage: true });
  await mobileButton.click();
  await expect(page).toHaveURL(/encomenda\?rapido=1/);
  await expect(
    page.getByRole('navigation', { name: 'Etapas da encomenda' }).getByRole('button'),
  ).toHaveCount(3);
  await expect(page.getByRole('button', { name: 'Receber por entrega' })).toHaveCount(0);
  await page.getByLabel('Data solicitada').fill(eventDate);
  await page.getByLabel('Horário solicitado').fill('16:30');
  await page.getByLabel('Unidade para retirada').selectOption('vinhais');
  const next = page
    .locator('.builder-navigation')
    .getByRole('button', { name: 'Continuar', exact: true });
  await next.click();
  await page.getByLabel('Ocasião da encomenda').selectOption('Encontro entre amigos');
  await page.getByLabel('Seu nome').fill('Cliente LP Curta');
  await page.getByLabel('WhatsApp com DDD').fill('98999999999');
  await next.click();
  await expect(page.getByRole('region', { name: 'Revisão' })).toContainText('Vinhais');
  await expect(page.getByRole('region', { name: 'Revisão' })).toContainText(
    'pagar 50% do valor total',
  );
  await page.getByRole('checkbox').check();
  await page
    .locator('.mobile-order-bar')
    .getByRole('button', { name: 'Salvar e abrir WhatsApp' })
    .click();
  await expect(page.getByRole('region', { name: 'Revisão' }).getByRole('alert')).toContainText(
    'Escolha Pix ou cartão',
  );
  await page.getByRole('radio', { name: 'Pix', exact: true }).check();
  await page.screenshot({
    path: join(tmpdir(), 'dezembro-mix-qa', 'payment-review-mobile.png'),
    fullPage: true,
  });
  const saved = page.waitForResponse(
    (response) => response.url().endsWith('/api/orders') && response.request().method() === 'POST',
  );
  await page
    .locator('.mobile-order-bar')
    .getByRole('button', { name: 'Salvar e abrir WhatsApp' })
    .click();
  const response = await saved;
  expect(response.status()).toBe(201);
  const result = await response.json();
  await page.waitForURL((url) => url.hostname === 'wa.me');
  expect(new URL(page.url()).pathname).toBe('/5598985230503');
  expect(new URL(page.url()).searchParams.get('text')).toBe(result.message);
  for (const value of [
    'Cliente LP Curta',
    'Volume total: 14 L',
    'Unidade: Vinhais',
    'Horário: 16:30',
    'Forma de pagamento: Pix',
    'pagar 50% do valor total',
  ])
    expect(result.message).toContain(value);
  expect(result.message).not.toContain('R$');
  expect(errors).toEqual([]);
});
