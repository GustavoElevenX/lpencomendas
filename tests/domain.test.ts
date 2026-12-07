import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seedCatalog, seedSettings } from '../src/server/seed-data';
import {
  mergeLines,
  recommend,
  orderVolume,
  replaceLine,
  sameComposition,
} from '../src/lib/recommendation';
import { sugarChoices } from '../src/lib/sugar';
import { priceOrder } from '../src/server/pricing';
import { validateSchedule, eventInstant } from '../src/lib/scheduling';
import {
  validDocument,
  orderSchema,
  publicEventSchema,
  settingsSchema,
} from '../src/server/validation';
import { cleanAttribution, csv, metrics, production } from '../src/lib/analytics';
import { DEFAULT_WHATSAPP, whatsappMessage, whatsappLink } from '../src/lib/whatsapp';
import type { Order, PublicCatalog } from '../src/lib/types';
const c = seedCatalog();
const s = seedSettings();
function pub(): PublicCatalog {
  return { ...c, packages: c.packages.map((p) => ({ ...p, available: true })) };
}
test('importação exata: 16 produtos e 71 SKUs únicos', () => {
  assert.equal(c.products.length, 16);
  assert.equal(c.skus.length, 71);
  assert.equal(new Set(c.skus.map((x) => x.id)).size, 71);
  assert.equal(c.skus.find((s) => s.id === 'laranja-5000')!.priceCents, 9499);
  assert.equal(c.skus.find((s) => s.id === 'agua-coco-300')!.priceCents, 649);
});
test('tamanhos ausentes não são cadastrados; açúcar não é presumido', () => {
  assert.equal(
    c.skus.find((x) => x.id === 'abacaxi-200'),
    undefined,
  );
  assert.equal(c.skus.filter((x) => x.volumeMl === 200).length, 7);
  assert(c.skus.every((x) => x.sugar === 'unspecified'));
});
test('pacotes oficiais têm composição, volume e valores próprios', () => {
  for (const [i, ml] of [10000, 20000, 40000, 60000].entries())
    assert.equal(orderVolume(c.packages[i].items, c.skus), ml);
  assert.deepEqual(
    c.packages.map((p) => p.priceCents),
    [17203, 33476, 63697, 94848],
  );
  assert.equal(c.packages[2].items.length, 6);
  assert.equal(
    c.packages[3].items.reduce((s, i) => s + i.quantity, 0),
    12,
  );
});

test('com e sem açúcar mantêm quantidades separadas para o mesmo sabor e tamanho', () => {
  const lines = mergeLines([
    { skuId: 'laranja-1000', quantity: 1, sugar: 'with' },
    { skuId: 'laranja-1000', quantity: 2, sugar: 'without' },
    { skuId: 'laranja-1000', quantity: 3, sugar: 'with' },
  ]);
  assert.equal(lines.length, 2);
  assert.equal(lines.find((i) => i.sugar === 'with')?.quantity, 4);
  assert.equal(lines.find((i) => i.sugar === 'without')?.quantity, 2);
  assert.equal(orderVolume(lines, c.skus), 6000);
  const quote = priceOrder(c, { ...s, pricingApproved: true }, lines, null, 'pickup');
  assert.equal(quote.items.length, 2);
  assert.equal(quote.pricingPending, true);
  assert.deepEqual(new Set(quote.items.map((i) => i.sugar)), new Set(['with', 'without']));
  const combined = replaceLine(
    lines,
    lines.find((i) => i.sugar === 'without')!,
    { skuId: 'laranja-1000', quantity: 2, sugar: 'with' },
  );
  assert.equal(combined.length, 1);
  assert.equal(combined[0].quantity, 6);
  const customized = c.packages[0].items.map((item, index) =>
    index ? item : { ...item, sugar: 'without' as const },
  );
  assert.equal(priceOrder(c, s, customized, c.packages[0].id, 'pickup').fixedPackage, false);
  assert.throws(
    () =>
      priceOrder(
        c,
        s,
        [
          { skuId: 'laranja-1000', quantity: 6000, sugar: 'with' },
          { skuId: 'laranja-1000', quantity: 6000, sugar: 'without' },
        ],
        null,
        'pickup',
      ),
    /Quantidade/,
  );
});

test('opções de açúcar respeitam variações cadastradas e indisponibilidade', () => {
  const base = c.skus.find((sku) => sku.id === 'laranja-1000')!;
  assert.deepEqual(
    sugarChoices([base], 1000).map((choice) => choice.sugar),
    ['with', 'without'],
  );
  const variants = [
    base,
    { ...base, id: 'laranja-com', sugar: 'with' as const },
    { ...base, id: 'laranja-sem', sugar: 'without' as const, available: false },
  ];
  assert.deepEqual(
    sugarChoices(variants, 1000).map((choice) => choice.sku.id),
    ['laranja-com'],
  );
  const catalog = { ...c, skus: [...c.skus, ...variants.slice(1)] };
  assert.throws(
    () =>
      priceOrder(catalog, s, [{ skuId: base.id, quantity: 1, sugar: 'without' }], null, 'pickup'),
    /variação de açúcar/,
  );
  assert.throws(
    () =>
      priceOrder(
        catalog,
        s,
        [{ skuId: 'laranja-com', quantity: 1, sugar: 'without' }],
        null,
        'pickup',
      ),
    /não está disponível/,
  );
  const merged = priceOrder(
    catalog,
    s,
    [
      { skuId: 'laranja-com', quantity: 1 },
      { skuId: 'laranja-com', quantity: 2, sugar: 'with' },
    ],
    null,
    'pickup',
  );
  assert.equal(merged.items.length, 1);
  assert.equal(merged.items[0].quantity, 3);
});
for (const guests of [10, 20, 25, 35, 37, 50, 75, 100, 125, 150, 200, 300])
  test(`${guests} pessoas: ${guests * 400} ml, sem arredondar convidados`, () => {
    const r = recommend(pub(), guests);
    assert.equal(r.targetMl, guests * 400);
    assert.equal(r.volumeMl, guests * 400);
    assert.equal(orderVolume(r.items, c.skus), r.volumeMl);
    if ([25, 50, 100, 150].includes(guests)) assert.equal(r.packageId, `p${guests}`);
    else assert.equal(r.packageId, null);
  });
test('recomendação para 35 pessoas usa duas garrafas 5L e duas 2L', () => {
  const r = recommend(pub(), 35);
  assert.deepEqual(
    r.items.map((i) => c.skus.find((s) => s.id === i.skuId)!.volumeMl).sort((a, b) => a - b),
    [2000, 2000, 5000, 5000],
  );
});
test('algoritmo determinístico e preferências respeitadas', () => {
  assert.deepEqual(recommend(pub(), 37), recommend(pub(), 37));
  const r = recommend(pub(), 37, 400, 10000, ['laranja'], ['laranja']);
  assert(r.items.every((i) => i.skuId.startsWith('laranja-')));
});
test('sugestão alternativa modifica sabores e preserva volume', () => {
  assert.notDeepEqual(
    recommend(pub(), 35).items,
    recommend(pub(), 35, 400, 10000, undefined, [], 1).items,
  );
  assert.equal(recommend(pub(), 35, 400, 10000, undefined, [], 1).volumeMl, 14000);
});
test('quantidades inválidas e limite técnico são rejeitados', () => {
  for (const n of [0, -1, 1.5, NaN, Infinity, 10001]) assert.throws(() => recommend(pub(), n));
  assert.throws(() => recommend(pub(), 26, 400, 25));
});
test('limite técnico: recomendação para 10000 convidados permanece exata', () => {
  const r = recommend(pub(), 10000);
  assert.equal(r.volumeMl, 4000000);
  assert(r.items.every((i) => i.quantity <= 10000));
});
test('produto indisponível é excluído e pacote indisponível não é substituído silenciosamente', () => {
  const p = pub();
  p.skus = p.skus.map((s) => ({ ...s, available: !s.id.startsWith('laranja-') }));
  p.packages = p.packages.map((x) => ({ ...x, available: false }));
  const r = recommend(p, 25);
  assert.equal(r.packageId, null);
  assert(r.items.every((i) => !i.skuId.startsWith('laranja-')));
  assert.throws(() => recommend({ ...p, skus: [] }, 35));
});
test('embalagens restritas: menor excesso possível', () => {
  const p = pub();
  p.skus = p.skus.filter((s) => s.volumeMl === 2000);
  p.packages = [];
  const r = recommend(p, 37);
  assert.equal(r.volumeMl, 16000);
});
test('otimização global evita excedente em disponibilidade esparsa de tamanhos', () => {
  const p = pub();
  p.skus = p.skus.filter((s) => s.volumeMl === 5000 || s.volumeMl === 300);
  p.packages = [];
  const r = recommend(p, 27, 400, 10000, [], ['agua-coco']);
  assert.equal(r.volumeMl, 10800);
  assert.deepEqual(r.items, [{ skuId: 'agua-coco-300', quantity: 36 }]);
});
test('consumo administrativo diferente não indica pacote de volume insuficiente', () => {
  const r = recommend(pub(), 25, 500);
  assert.equal(r.targetMl, 12500);
  assert.equal(r.volumeMl, 12500);
  assert.equal(r.packageId, null);
});
test('personalização preserva referência, mas perde preço fixo', () => {
  const p = c.packages[0];
  const modified = [...p.items, { skuId: 'goiaba-1000', quantity: 1 }];
  const quote = priceOrder(c, s, modified, p.id, 'pickup');
  assert.equal(quote.fixedPackage, false);
  assert.equal(quote.subtotalCents, 9499 + 8999 + 1699);
  assert(!sameComposition(modified, p.items));
});
test('preço fixo dos pacotes não é substituído pela soma e não recebe desconto', () => {
  const active = {
    ...s,
    discounts: s.discounts.map((d) => ({
      ...d,
      active: true,
      approved: true,
      scope: 'all' as const,
    })),
  };
  for (const p of c.packages) {
    const q = priceOrder(c, active, p.items, p.id, 'pickup');
    assert.equal(q.totalCents, p.priceCents);
    assert.equal(q.discountCents, 0);
    assert(q.fixedPackage);
  }
});
test('descontos importados ficam pendentes', () => {
  const q = priceOrder(c, s, [{ skuId: 'laranja-5000', quantity: 5 }], null, 'pickup');
  assert.equal(q.discountCents, 0);
  assert(q.pricingPending);
  assert(s.discounts.every((d) => !d.active && !d.approved));
});
for (const [quantity, discountId] of [
  [4, 'combination-5'],
  [5, 'five-liter-15'],
] as const)
  test(`${quantity} garrafas de 5L: limiar e não cumulatividade`, () => {
    const active = {
      ...s,
      pricingApproved: true,
      discounts: s.discounts.map((d) => ({ ...d, active: true, approved: true })),
    };
    const q = priceOrder(c, active, [{ skuId: 'laranja-5000', quantity }], null, 'pickup');
    assert.equal(q.discountId, discountId);
    assert.equal(q.discountCents, Math.round(9499 * quantity * (quantity === 4 ? 0.05 : 0.15)));
  });
test('carrinho misto: abrangência configurável de 15%', () => {
  const active = {
    ...s,
    discounts: s.discounts.map((d) => ({ ...d, active: true, approved: true })),
  };
  const q = priceOrder(
    c,
    active,
    [
      { skuId: 'laranja-5000', quantity: 5 },
      { skuId: 'goiaba-1000', quantity: 1 },
    ],
    null,
    'pickup',
  );
  assert.equal(q.discountCents, Math.round(9499 * 5 * 0.15));
  active.discounts[1].scope = 'all';
  const all = priceOrder(
    c,
    active,
    [
      { skuId: 'laranja-5000', quantity: 5 },
      { skuId: 'goiaba-1000', quantity: 1 },
    ],
    null,
    'pickup',
  );
  assert.equal(all.discountCents, Math.round((9499 * 5 + 1699) * 0.15));
});
test('arredondamento financeiro em centavos', () => {
  const active = { ...s, discounts: [{ ...s.discounts[0], active: true, approved: true }] };
  assert.equal(
    priceOrder(c, active, [{ skuId: 'acerola-200', quantity: 1 }], null, 'pickup').discountCents,
    22,
  );
});
test('frete pendente e região configurada', () => {
  const q = priceOrder(c, s, [{ skuId: 'laranja-1000', quantity: 1 }], null, 'delivery', 'Cohama');
  assert(q.partial);
  assert.equal(q.deliveryCents, null);
  const configured = { ...s, deliveryRegions: [{ district: 'Cohama', feeCents: 1200 }] };
  assert.equal(
    priceOrder(c, configured, [{ skuId: 'laranja-1000', quantity: 1 }], null, 'delivery', 'cohama')
      .deliveryCents,
    1200,
  );
});
test('preço ou disponibilidade inválida do frontend não são aceitos', () => {
  assert.throws(() => priceOrder(c, s, [{ skuId: 'nao-existe', quantity: 1 }], null, 'pickup'));
  assert.throws(() => priceOrder(c, s, [{ skuId: 'laranja-1000', quantity: -1 }], null, 'pickup'));
  const changed = structuredClone(c);
  changed.skus.find((s) => s.id === 'laranja-1000')!.available = false;
  assert.throws(() =>
    priceOrder(changed, s, [{ skuId: 'laranja-1000', quantity: 1 }], null, 'pickup'),
  );
});
test('48 horas corridas exatas em America/Fortaleza', () => {
  const now = new Date('2026-12-01T15:00:00Z');
  const schedule = {
    date: '2026-12-03',
    time: '12:00',
    mode: 'delivery' as const,
    storeId: '',
    district: '',
  };
  assert.equal(validateSchedule(schedule, s, now), '2026-12-03T15:00:00.000Z');
  assert.throws(() => validateSchedule({ ...schedule, time: '11:59' }, s, now));
  assert.equal(eventInstant(schedule.date, schedule.time).getTime() - now.getTime(), 48 * 3600000);
});
test('data inexistente, bloqueios, horário e unidade não aprovada', () => {
  const now = new Date('2026-12-01T00:00:00Z');
  const schedule = {
    date: '2026-12-10',
    time: '12:00',
    mode: 'delivery' as const,
    storeId: '',
    district: '',
  };
  assert.throws(() => validateSchedule({ ...schedule, date: '2027-02-30', time: '22:00' }, s, now));
  assert.throws(() => validateSchedule(schedule, { ...s, blockedDates: ['2026-12-10'] }, now));
  assert.throws(() =>
    validateSchedule(schedule, { ...s, hours: { '4': [{ start: '14:00', end: '18:00' }] } }, now),
  );
  assert.throws(() =>
    validateSchedule(
      { ...schedule, mode: 'pickup', storeId: 'cohama' },
      { ...s, stores: s.stores.map((store) => ({ ...store, approved: false })) },
      now,
    ),
  );
});

test('Cohama, Vinhais, Golden e Cohatrac aceitam solicitações de retirada', () => {
  assert.deepEqual(
    s.stores.map((store) => store.name),
    ['Cohama', 'Vinhais', 'Golden', 'Cohatrac'],
  );
  for (const store of s.stores) {
    assert.equal(
      validateSchedule(
        { date: '2026-12-10', time: '12:00', mode: 'pickup', storeId: store.id, district: '' },
        s,
        new Date('2026-12-01T00:00:00Z'),
      ),
      '2026-12-10T15:00:00.000Z',
    );
  }
});
test('feriado só abre com horário especial explícito', () => {
  const input = {
    date: '2026-12-25',
    time: '15:00',
    mode: 'delivery' as const,
    storeId: '',
    district: '',
  };
  assert.throws(() =>
    validateSchedule(input, { ...s, holidays: ['2026-12-25'] }, new Date('2026-12-01')),
  );
  assert.doesNotThrow(() =>
    validateSchedule(
      input,
      {
        ...s,
        holidays: ['2026-12-25'],
        specialHours: { '2026-12-25': [{ start: '14:00', end: '16:00' }] },
      },
      new Date('2026-12-01'),
    ),
  );
});
test('documentos PF/PJ validados, sem obrigatoriedade padrão', () => {
  assert(validDocument('529.982.247-25', 'pf'));
  assert(validDocument('11.222.333/0001-81', 'pj'));
  assert(validDocument('12.ABC.345/01DE-35', 'pj'));
  assert(validDocument('12.abc.345/01de-35', 'pj'));
  assert(!validDocument('12.ABC.345/01DE-00', 'pj'));
  assert(!validDocument('111.111.111-11', 'pf'));
  assert(!validDocument('11.111.111/1111-11', 'pj'));
  assert.equal(s.requireDocument, false);
});
test('schema protege de campos financeiros e analytics com PII', () => {
  assert(
    !publicEventSchema.safeParse({
      id: crypto.randomUUID(),
      name: 'order_confirmed',
      visitorId: crypto.randomUUID(),
      sessionId: crypto.randomUUID(),
      attribution: {},
      data: {},
    }).success,
  );
  assert(
    !publicEventSchema.safeParse({
      id: crypto.randomUUID(),
      name: 'page_view',
      visitorId: crypto.randomUUID(),
      sessionId: crypto.randomUUID(),
      attribution: {},
      data: { phone: '98999999999' },
    }).success,
  );
  assert(!orderSchema.safeParse({ priceCents: 1 }).success);
  assert(!settingsSchema.safeParse({ ...s, whatsapp: '98988858902' }).success);
});
test('atribuição elimina dados pessoais e parâmetros de URL', () => {
  const a = cleanAttribution({
    utm_source: 'instagram',
    utm_content: 'cliente@email.com',
    utm_campaign: '98999999999',
    referrer: 'https://site.com/pessoa?telefone=999',
    entryPage: '/encomenda?cpf=999',
  });
  assert.equal(a.utm_source, 'instagram');
  assert.equal(a.utm_content, undefined);
  assert.equal(a.utm_campaign, undefined);
  assert.equal(a.referrer, 'https://site.com');
  assert.equal(a.entryPage, '/encomenda');
});
function fixture(): Order {
  const quote = priceOrder(c, s, c.packages[0].items, 'p25', 'pickup');
  return {
    id: crypto.randomUUID(),
    code: 'DMX-000001',
    idempotencyKey: crypto.randomUUID(),
    occasion: 'Natal em família',
    guests: 25,
    packageId: 'p25',
    items: c.packages[0].items,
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
      type: 'pj',
      name: 'Maria',
      company: 'Empresa Exemplo',
      phone: '98999999999',
      document: '',
    },
    privacy: true,
    consent: false,
    attribution: {},
    createdAt: '2026-12-01T12:00:00Z',
    updatedAt: '2026-12-01T12:00:00Z',
    status: 'Solicitação recebida',
    volumeMl: 10000,
    quote,
    internalNotes: '',
    history: [],
    whatsappClicks: 0,
  };
}
test('WhatsApp inclui código, sabores e agendamento; nunca preços', () => {
  const message = whatsappMessage(fixture(), s.stores);
  assert(message.includes('DMX-000001'));
  assert(message.includes('Empresa Exemplo'));
  assert(message.includes('Cohama'));
  assert(!/R\$|172,03|17203|94,99/.test(message));
  assert.equal(whatsappLink('', message), null);
  assert(whatsappLink('5598999999999', message)?.startsWith('https://wa.me/5598999999999?text='));
});

test('WhatsApp inclui Pix ou cartão e a entrada de 50%, preservando pedidos antigos sem preferência', () => {
  const legacy = fixture();
  assert(!whatsappMessage(legacy, s.stores).includes('*PAGAMENTO*'));
  for (const [method, label] of [
    ['pix', 'Pix'],
    ['card', 'Cartão'],
  ] as const) {
    const message = whatsappMessage({ ...legacy, paymentMethod: method }, s.stores);
    assert(message.includes(`Forma de pagamento: ${label}`));
    assert(message.includes('pagar 50% do valor total'));
    assert(!message.includes('R$'));
  }
});

test('WhatsApp autorizado preserva o resumo completo de retirada e os caracteres da mensagem', () => {
  const order = fixture();
  order.schedule.notes = 'Sem gelo & manter refrigerado.\nRetirada pelo responsável.';
  const message = whatsappMessage(order, s.stores);
  const url = new URL(whatsappLink(DEFAULT_WHATSAPP, message)!);
  assert.equal(url.pathname, '/5598985230503');
  assert.equal(url.searchParams.get('text'), message);
  for (const value of [
    order.code,
    order.customer.name,
    order.customer.phone,
    order.customer.company,
    order.occasion,
    '25 pessoas',
    'Pacote oficial',
    '1x Laranja — 5 L — A confirmar',
    '1x Morangola — 5 L — A confirmar',
    'Total de embalagens: 2',
    'Volume total: 10 L',
    '20/12/2026',
    '16:00',
    'Modalidade: Retirada',
    'Unidade: Cohama',
    s.stores.find((store) => store.id === 'cohama')!.address,
    order.schedule.notes,
  ])
    assert(message.includes(value), `Resumo sem o campo: ${value}`);
});

test('WhatsApp inclui endereço completo da entrega e opções de açúcar', () => {
  const order = fixture();
  order.schedule = {
    ...order.schedule,
    mode: 'delivery',
    street: 'Rua de Teste',
    number: '25',
    district: 'Cohama',
    cep: '65000-000',
    complement: 'Sala 2',
    reference: 'Ao lado da praça',
  };
  order.quote.items[0].sugar = 'without';
  const message = whatsappMessage(order, s.stores);
  for (const value of [
    'Modalidade: Entrega',
    'Rua de Teste, 25 — Cohama',
    'CEP: 65000-000',
    'Complemento: Sala 2',
    'Referência: Ao lado da praça',
    'Sem açúcar',
  ])
    assert(message.includes(value));
  assert(!message.includes('Unidade:'));
  assert(!/R\$|priceCents/.test(message));
});
test('produção e faturamento excluem solicitações e cancelamentos', () => {
  const pending = fixture();
  const confirmed = { ...fixture(), id: crypto.randomUUID(), status: 'Confirmado' as const };
  const cancelled = { ...fixture(), id: crypto.randomUUID(), status: 'Cancelado' as const };
  const report = production([pending, confirmed, cancelled], '2026-12-20');
  assert.equal(report.confirmed.length, 1);
  assert.equal(report.pending.length, 1);
  assert.equal(report.volumeMl, 10000);
  assert.equal(
    report.rows.reduce((n, r) => n + r.quantity, 0),
    2,
  );
  const m = metrics([pending, confirmed, cancelled], []);
  assert.equal(m.saved, 3);
  assert.equal(m.confirmed, 1);
  assert.equal(m.revenueCents, 17203);
  assert.equal(m.potentialCents, 34406);
});
test('CSV neutraliza fórmulas e aspas', () => {
  const text = csv([['=CMD()', 'a"b', '+555']]);
  assert(text.includes("'=CMD()"));
  assert(text.includes('a""b'));
  assert(text.includes("'+555"));
});
