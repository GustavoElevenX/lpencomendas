import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import {
  seed,
  readCatalog,
  readSettings,
  saveSettings,
  saveCatalog,
  readOrders,
  readEvents,
} from '../src/server/repository';
import { closeDb, ensureDb } from '../src/server/database';
import {
  submitOrder,
  updateOrder,
  publicReceipt,
  verifyReceipt,
  trackWhatsapp,
} from '../src/server/orders';
import { hashPassword, verifyPassword, verifySession, signSession } from '../src/server/security';
import type { OrderInput } from '../src/lib/types';
import { orderSchema } from '../src/server/validation';
import { production } from '../src/lib/analytics';
import { dispatchConversions, conversionStatus } from '../src/server/conversions';
const directory = mkdtempSync(join(tmpdir(), 'mix-integration-'));
process.env.LOCAL_DB_PATH = join(directory, 'test.sqlite');
delete process.env.DATABASE_URL;
process.env.SESSION_SECRET = 'integration-only-session-secret-32-characters';
after(async () => {
  await closeDb();
  rmSync(directory, { recursive: true, force: true });
});
function input(): OrderInput {
  return {
    idempotencyKey: randomUUID(),
    occasion: 'Natal em família',
    guests: 35,
    packageId: null,
    items: [
      { skuId: 'laranja-5000', quantity: 1 },
      { skuId: 'morangola-5000', quantity: 1 },
      { skuId: 'maracuja-2000', quantity: 1 },
      { skuId: 'goiaba-2000', quantity: 1 },
    ],
    schedule: {
      mode: 'pickup',
      date: '2026-12-20',
      time: '16:00',
      storeId: 'cohama',
      cep: '',
      street: '',
      number: '',
      district: '',
      complement: '',
      reference: '',
      notes: '',
    },
    customer: {
      type: 'pf',
      name: 'Cliente Teste',
      company: '',
      phone: '98999999999',
      document: '',
    },
    paymentMethod: 'pix',
    privacy: true,
    consent: true,
    visitorId: randomUUID(),
    sessionId: randomUUID(),
    attribution: { utm_source: 'instagram' },
  };
}
const now = new Date('2026-12-01T12:00:00Z');
test('banco, seed, solicitação, idempotência, snapshot, atendimento e auditoria', async () => {
  await seed();
  const initialCatalog = await readCatalog();
  assert.equal(initialCatalog.products.length, 16);
  assert.equal(initialCatalog.skus.length, 71);
  assert.deepEqual(
    initialCatalog.packages.map((p) => p.items.length),
    [2, 3, 6, 7],
  );
  const settings = await readSettings();
  settings.whatsapp = '5598999999999';
  await saveSettings(settings, 'test-admin');
  const data = input();
  const [first, retry] = await Promise.all([submitOrder(data, now), submitOrder(data, now)]);
  assert.equal(first.id, retry.id);
  assert.equal(first.code, 'DMX-000001');
  assert.equal((await readOrders()).length, 1);
  assert.equal(first.status, 'Solicitação recebida');
  assert.equal(first.paymentMethod, 'pix');
  assert.equal(first.quote.partial, false);
  assert.equal(first.quote.deliveryCents, 0);
  assert.equal(first.volumeMl, 14000);
  const events = await readEvents();
  assert.equal(events.filter((e) => e.name === 'order_submitted').length, 1);
  assert(!JSON.stringify(events).includes('Cliente Teste'));
  assert(!JSON.stringify(events).includes('98999999999'));
  const response = publicReceipt(first, settings);
  assert.equal(verifyReceipt(response.receipt), first.id);
  assert.equal(verifyReceipt(response.receipt + 'tampered'), null);
  assert(!JSON.stringify(response).includes('priceCents'));
  assert(response.whatsappUrl);
  await trackWhatsapp(first.id);
  await trackWhatsapp(first.id);
  assert.equal((await readOrders())[0].status, 'Solicitação recebida');
  assert.equal((await readEvents()).filter((e) => e.name === 'whatsapp_clicked').length, 1);
  const catalog = await readCatalog();
  const previousPrice = first.quote.items[0].unitCents;
  catalog.skus.find((s) => s.id === first.quote.items[0].skuId)!.priceCents += 10000;
  await saveCatalog(catalog, 'test-admin');
  await seed();
  assert.equal(
    (await readCatalog()).skus.find((s) => s.id === first.quote.items[0].skuId)!.priceCents,
    previousPrice + 10000,
  );
  assert.equal((await readOrders())[0].quote.items[0].unitCents, previousPrice);
  assert.equal((await readSettings()).whatsapp, settings.whatsapp);
  await assert.rejects(() => updateOrder(first.id, { status: 'Confirmado' }, 'test-admin'));
  const approved = await readSettings();
  approved.pricingApproved = true;
  await saveSettings(approved, 'test-admin');
  await assert.rejects(() => updateOrder(first.id, { status: 'Confirmado' }, 'test-admin'));
  const confirmed = await updateOrder(
    first.id,
    {
      status: 'Confirmado',
      approveQuote: true,
      adjustedCents: 25000,
      internalNotes: 'Orçamento aprovado manualmente.',
    },
    'test-admin',
  );
  assert.equal(confirmed.status, 'Confirmado');
  assert.equal(confirmed.quote.adjustedCents, 25000);
  assert.equal(confirmed.quote.items[0].unitCents, previousPrice);
  assert.equal((await readEvents()).filter((e) => e.name === 'order_confirmed').length, 1);
  await updateOrder(first.id, { status: 'Em preparação' }, 'test-admin');
  assert.equal((await readEvents()).filter((e) => e.name === 'order_confirmed').length, 1);
  const db = await ensureDb();
  assert((await db.query('SELECT * FROM audit')).length >= 4);
  assert.equal((await db.query('SELECT * FROM price_history')).length, 1);
  assert.equal((await db.query('SELECT * FROM quotes WHERE order_id=?', [first.id])).length, 2);
  const noConsent = input();
  noConsent.consent = false;
  const anonymous = await submitOrder(noConsent, now);
  assert.equal(anonymous.visitorId, undefined);
  assert.deepEqual(anonymous.attribution, {});
  assert.equal((await readEvents()).filter((e) => e.name === 'order_submitted').length, 1);
  const capacity = await readSettings();
  capacity.capacity['2026-12-20'] = 14000;
  await saveSettings(capacity, 'test-admin');
  await assert.rejects(() => submitOrder(input(), now), /capacidade/);
});
test('pagamento exige Pix ou cartão, persiste a preferência e mantém a confirmação com a equipe', async () => {
  const request = input();
  request.schedule.date = '2026-12-22';
  request.consent = false;
  const { paymentMethod: _paymentMethod, ...withoutPayment } = request;
  assert(!orderSchema.safeParse(withoutPayment).success);
  const invalid = { ...request, paymentMethod: 'cash' as OrderInput['paymentMethod'] };
  assert(!orderSchema.safeParse(invalid).success);
  const count = (await readOrders()).length;
  await assert.rejects(() => submitOrder(invalid, now), /Pix ou cartão/);
  assert.equal((await readOrders()).length, count);
  for (const paymentMethod of ['pix', 'card'] as const) {
    const order = await submitOrder(
      { ...request, idempotencyKey: randomUUID(), paymentMethod },
      now,
    );
    const saved = (await readOrders()).find((o) => o.id === order.id);
    assert.equal(saved?.paymentMethod, paymentMethod);
    assert.equal(saved?.status, 'Solicitação recebida');
  }
});

test('novas solicitações exigem retirada em unidade válida e rejeitam delivery sem salvar', async () => {
  const count = (await readOrders()).length;
  const request = input();
  request.schedule.date = '2026-12-22';
  assert(orderSchema.safeParse(request).success);
  request.schedule.mode = 'delivery';
  request.schedule.street = 'Rua de Teste';
  request.schedule.number = '1';
  request.schedule.district = 'Cohama';
  assert(!orderSchema.safeParse(request).success);
  await assert.rejects(() => submitOrder(request, now), /somente para retirada/);
  request.schedule.mode = 'pickup';
  request.schedule.storeId = '';
  assert(!orderSchema.safeParse(request).success);
  await assert.rejects(() => submitOrder(request, now), /unidade/);
  request.schedule.storeId = 'unidade-inexistente';
  await assert.rejects(() => submitOrder(request, now), /unidade/);
  assert.equal((await readOrders()).length, count);
});

test('açúcar por item persiste sem misturar quantidades no WhatsApp e na produção', async () => {
  const request = input();
  request.schedule.date = '2026-12-23';
  request.consent = false;
  request.items = [
    { skuId: 'laranja-1000', quantity: 2, sugar: 'with' },
    { skuId: 'laranja-1000', quantity: 3, sugar: 'without' },
  ];
  assert(orderSchema.safeParse(request).success);
  assert(
    !orderSchema.safeParse({ ...request, items: [{ ...request.items[0], sugar: 'invalid' }] })
      .success,
  );
  const order = await submitOrder(request, now);
  const saved = (await readOrders()).find((o) => o.id === order.id)!;
  assert.deepEqual(saved.items, request.items);
  assert.equal(saved.quote.items.length, 2);
  const summary = publicReceipt(saved, await readSettings()).message;
  assert(summary.includes('2x Laranja — 1 L — Com açúcar'));
  assert(summary.includes('3x Laranja — 1 L — Sem açúcar'));
  const sql = await ensureDb();
  const stored = await sql.query('SELECT quantity,payload FROM order_items WHERE order_id=?', [
    order.id,
  ]);
  assert.equal(stored.length, 1);
  assert.equal(stored[0].quantity, 5);
  assert.equal(JSON.parse(stored[0].payload).variations.length, 2);
  const confirmed = { ...saved, status: 'Confirmado' as const };
  const rows = production([confirmed], request.schedule.date).rows;
  assert.equal(rows.length, 2);
  assert.equal(rows.find((row) => row.sugar === 'with')?.quantity, 2);
  assert.equal(rows.find((row) => row.sugar === 'without')?.quantity, 3);
});

test('retirada persiste a unidade escolhida nas quatro lojas habilitadas', async () => {
  const settings = await readSettings();
  for (const store of settings.stores) {
    const request = input();
    request.consent = false;
    request.schedule = {
      ...request.schedule,
      date: '2026-12-22',
      mode: 'pickup',
      storeId: store.id,
    };
    const order = await submitOrder(request, now);
    const saved = (await readOrders()).find((item) => item.id === order.id);
    assert.equal(saved?.schedule.mode, 'pickup');
    assert.equal(saved?.schedule.storeId, store.id);
    assert.equal(saved?.status, 'Solicitação recebida');
  }
});

test('autenticação: hash, assinatura, expiração e adulteração', () => {
  const hash = hashPassword('senha-de-teste-forte');
  assert(verifyPassword('senha-de-teste-forte', hash));
  assert(!verifyPassword('incorreta', hash));
  assert(!verifyPassword('senha-de-teste-forte', 'invalid'));
  const token = signSession({ actor: 'admin', exp: Date.now() + 10000 });
  assert.equal(verifySession(token)?.actor, 'admin');
  assert.equal(verifySession(token + 'x'), null);
  assert.equal(verifySession(signSession({ actor: 'admin', exp: Date.now() - 1 })), null);
});
test('fila CAPI: somente confirmação autorizada, payload pseudonimizado e deduplicação', async () => {
  const s = await readSettings();
  s.pricingApproved = true;
  s.analytics = { ga4: '', metaPixel: '123456789', capi: true, confirmedConversion: true };
  await saveSettings(s, 'test-admin');
  const draft = input();
  draft.schedule.date = '2026-12-21';
  const order = await submitOrder(draft, now);
  assert.deepEqual(await conversionStatus(), {});
  await updateOrder(
    order.id,
    { status: 'Confirmado', approveQuote: true, adjustedCents: 30000 },
    'test-admin',
  );
  assert.equal((await conversionStatus()).pending, 1);
  const originalFetch = globalThis.fetch;
  const payloads: any[] = [];
  process.env.META_CAPI_TOKEN = 'fake-test-token-never-sent';
  globalThis.fetch = async (_url, options) => {
    payloads.push(JSON.parse(String(options?.body)));
    return Response.json({ events_received: 1 });
  };
  try {
    const result = await dispatchConversions('test-admin');
    assert.equal(result.sent, 1);
    assert.equal((await conversionStatus()).sent, 1);
    assert.equal((await dispatchConversions('test-admin')).sent, 0);
    assert.equal(payloads.length, 1);
    const event = payloads[0].data[0];
    assert.equal(event.event_name, 'Purchase');
    assert.equal(event.custom_data.value, 300);
    assert.equal(event.event_id, `${order.id}-purchase`);
    assert.match(event.user_data.external_id[0], /^[a-f0-9]{64}$/);
    assert(!JSON.stringify(event).includes('Cliente Teste'));
    assert(!JSON.stringify(event).includes('98999999999'));
    assert(!JSON.stringify(event).includes('Rua de Teste'));
  } finally {
    globalThis.fetch = originalFetch;
    delete process.env.META_CAPI_TOKEN;
  }
});
