import 'server-only';
import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Order, OrderInput, Settings, Status } from '../lib/types';
import { confirmedStatuses } from '../lib/types';
import { orderVolume } from '../lib/recommendation';
import { validateSchedule } from '../lib/scheduling';
import { priceOrder } from './pricing';
import { transaction } from './database';
import { audit, init, insertEvent, readCatalog, readOrders, readSettings } from './repository';
import { cleanAttribution } from '../lib/analytics';
import { HttpError } from './security';
import { whatsappLink, whatsappMessage } from '../lib/whatsapp';
import { paymentMethods } from '../lib/payment';
function receiptSignature(value: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32)
    throw new HttpError(
      503,
      'O recebimento de solicitações está aguardando configuração do servidor.',
    );
  return createHmac('sha256', secret).update(value).digest('base64url');
}
export function receipt(order: Order) {
  const data = Buffer.from(JSON.stringify({ id: order.id, exp: Date.now() + 86400000 })).toString(
    'base64url',
  );
  return `${data}.${receiptSignature(data)}`;
}
export function verifyReceipt(token: string) {
  try {
    const [data, s] = token.split('.');
    const sig = Buffer.from(s || '');
    const actual = Buffer.from(receiptSignature(data));
    if (sig.length !== actual.length || !timingSafeEqual(sig, actual)) return null;
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString());
    return parsed.exp > Date.now() && typeof parsed.id === 'string' ? (parsed.id as string) : null;
  } catch {
    return null;
  }
}
export async function submitOrder(input: OrderInput, now = new Date()) {
  await init();
  // Verify the signing key before committing, so the saved response is always recoverable.
  receiptSignature('check');
  return transaction(async (c) => {
    const previous = await c.query('SELECT payload FROM orders WHERE idempotency_key=?', [
      input.idempotencyKey,
    ]);
    if (previous.length) {
      const old: Order = JSON.parse(previous[0].payload);
      if (old.customer.phone !== input.customer.phone || old.customer.name !== input.customer.name)
        throw new HttpError(409, 'Chave de solicitação já utilizada. Reinicie a encomenda.');
      return old;
    }
    if (input.schedule.mode !== 'pickup')
      throw new HttpError(
        400,
        'As encomendas estão disponíveis somente para retirada nas unidades.',
      );
    const [catalog, settings] = await Promise.all([readCatalog(c), readSettings(c)]);
    if (!paymentMethods.includes(input.paymentMethod))
      throw new HttpError(400, 'Escolha Pix ou cartão como forma de pagamento.');
    if (input.guests && input.guests > settings.maxGuests)
      throw new Error('A quantidade excede o limite de convidados.');
    if (settings.requireDocument && !input.customer.document)
      throw new Error('Informe o documento solicitado.');
    validateSchedule(input.schedule, settings, now);
    const quote = priceOrder(
      catalog,
      settings,
      input.items,
      input.packageId,
      input.schedule.mode,
      input.schedule.district,
    );
    const volumeMl = orderVolume(input.items, catalog.skus);
    const capacity = settings.capacity[input.schedule.date];
    if (capacity !== undefined) {
      const booked = (await readOrders(c))
        .filter(
          (o) => o.schedule.date === input.schedule.date && confirmedStatuses.includes(o.status),
        )
        .reduce((s, o) => s + o.volumeMl, 0);
      if (booked + volumeMl > capacity)
        throw new Error(
          'A capacidade configurada para esta data foi atingida. Escolha outra data.',
        );
    }
    const next = await c.query(
      "UPDATE counters SET value=value+1 WHERE id='order' RETURNING value",
    );
    const id = randomUUID();
    const at = now.toISOString();
    const customerId = randomUUID();
    const order: Order = {
      ...input,
      attribution: input.consent ? cleanAttribution(input.attribution) : {},
      visitorId: input.consent ? input.visitorId : undefined,
      sessionId: input.consent ? input.sessionId : undefined,
      website: undefined,
      id,
      code: `DMX-${String(next[0].value).padStart(6, '0')}`,
      createdAt: at,
      updatedAt: at,
      status: 'Solicitação recebida',
      quote,
      volumeMl,
      internalNotes: '',
      history: [{ at, actor: 'cliente', action: 'Solicitação recebida' }],
      whatsappClicks: 0,
    };
    await c.query('INSERT INTO customers(id,payload,created_at) VALUES(?,?,?)', [
      customerId,
      JSON.stringify(input.customer),
      at,
    ]);
    await c.query(
      'INSERT INTO orders(id,code,idempotency_key,created_at,event_date,status,customer_id,payload) VALUES(?,?,?,?,?,?,?,?)',
      [
        id,
        order.code,
        input.idempotencyKey,
        at,
        input.schedule.date,
        order.status,
        customerId,
        JSON.stringify(order),
      ],
    );
    const storedItems = new Map<string, typeof quote.items>();
    for (const item of quote.items)
      storedItems.set(item.skuId, [...(storedItems.get(item.skuId) || []), item]);
    for (const variants of storedItems.values()) {
      const first = variants[0];
      const quantity = variants.reduce((total, item) => total + item.quantity, 0);
      const item =
        variants.length === 1
          ? first
          : { ...first, sugar: 'unspecified', quantity, variations: variants };
      await c.query(
        'INSERT INTO order_items(order_id,sku_id,quantity,unit_cents,payload) VALUES(?,?,?,?,?)',
        [id, first.skuId, quantity, first.unitCents, JSON.stringify(item)],
      );
    }
    await c.query('INSERT INTO quotes(id,order_id,payload,created_at,actor) VALUES(?,?,?,?,?)', [
      randomUUID(),
      id,
      JSON.stringify(quote),
      at,
      'sistema',
    ]);
    await c.query('INSERT INTO status_history(id,order_id,status,at,actor) VALUES(?,?,?,?,?)', [
      randomUUID(),
      id,
      order.status,
      at,
      'cliente',
    ]);
    if (order.consent && order.visitorId && order.sessionId)
      await insertEvent(c, {
        id: randomUUID(),
        name: 'order_submitted',
        at,
        visitorId: order.visitorId,
        sessionId: order.sessionId,
        orderId: id,
        attribution: order.attribution,
        data: {},
      });
    return order;
  });
}
export function publicReceipt(order: Order, settings: Settings) {
  const message = whatsappMessage(order, settings.stores);
  return {
    code: order.code,
    receipt: receipt(order),
    message,
    whatsappUrl: whatsappLink(settings.whatsapp, message),
  };
}
export async function trackWhatsapp(id: string) {
  await init();
  return transaction(async (c) => {
    const row = (await c.query('SELECT payload FROM orders WHERE id=?', [id]))[0];
    if (!row) throw new HttpError(404, 'Solicitação não encontrada.');
    const order: Order = JSON.parse(row.payload);
    const settings = await readSettings(c);
    const url = whatsappLink(settings.whatsapp, whatsappMessage(order, settings.stores));
    if (!url) throw new HttpError(409, 'A equipe ainda precisa configurar o WhatsApp central.');
    order.whatsappClicks++;
    await c.query('UPDATE orders SET payload=? WHERE id=?', [JSON.stringify(order), id]);
    if (order.consent && order.visitorId && order.sessionId)
      await insertEvent(c, {
        id: `${order.id}-whatsapp`,
        name: 'whatsapp_clicked',
        at: new Date().toISOString(),
        visitorId: order.visitorId,
        sessionId: order.sessionId,
        orderId: id,
        attribution: order.attribution,
        data: {},
      });
    return url;
  });
}
export async function updateOrder(
  id: string,
  patch: {
    status?: Status;
    adjustedCents?: number | null;
    internalNotes?: string;
    approveQuote?: boolean;
  },
  actor: string,
) {
  await init();
  return transaction(async (c) => {
    const row = (await c.query('SELECT payload FROM orders WHERE id=?', [id]))[0];
    if (!row) throw new HttpError(404, 'Solicitação não encontrada.');
    const order: Order = JSON.parse(row.payload);
    const settings = await readSettings(c);
    const previous = structuredClone(order);
    const at = new Date().toISOString();
    if (patch.approveQuote) {
      if (!settings.pricingApproved)
        throw new Error('Aprove a tabela comercial antes do orçamento.');
      order.quote.pricingPending = false;
      order.quote.approvedBy = actor;
    }
    if (patch.adjustedCents !== undefined) {
      order.quote.adjustedCents = patch.adjustedCents;
      order.quote.approvedBy = actor;
    }
    if (patch.internalNotes !== undefined) order.internalNotes = patch.internalNotes;
    if (patch.status && patch.status !== order.status) {
      if (confirmedStatuses.includes(patch.status)) {
        if (order.quote.pricingPending || !settings.pricingApproved)
          throw new Error('Aprove a tabela e o orçamento antes de confirmar a venda.');
        if (order.quote.partial && order.quote.adjustedCents === null)
          throw new Error('Defina um valor final incluindo o frete pendente antes de confirmar.');
        const cap = settings.capacity[order.schedule.date];
        const booked = (await readOrders(c))
          .filter(
            (o) =>
              o.id !== id &&
              o.schedule.date === order.schedule.date &&
              confirmedStatuses.includes(o.status),
          )
          .reduce((s, o) => s + o.volumeMl, 0);
        if (cap !== undefined && booked + order.volumeMl > cap)
          throw new Error('A capacidade de produção para esta data foi atingida.');
      }
      const enteringConfirmed =
        confirmedStatuses.includes(patch.status) && !confirmedStatuses.includes(order.status);
      order.status = patch.status;
      order.history.push({ at, actor, action: patch.status });
      await c.query('INSERT INTO status_history(id,order_id,status,at,actor) VALUES(?,?,?,?,?)', [
        randomUUID(),
        id,
        patch.status,
        at,
        actor,
      ]);
      const eventName = enteringConfirmed
        ? 'order_confirmed'
        : patch.status === 'Cancelado'
          ? 'order_cancelled'
          : patch.status === 'Orçamento enviado'
            ? 'quote_sent'
            : null;
      if (eventName && order.consent && order.visitorId && order.sessionId)
        await insertEvent(c, {
          id: randomUUID(),
          name: eventName,
          at,
          visitorId: order.visitorId,
          sessionId: order.sessionId,
          orderId: id,
          attribution: order.attribution,
          data: {},
        });
      if (
        enteringConfirmed &&
        order.consent &&
        settings.analytics.capi &&
        settings.analytics.confirmedConversion &&
        settings.analytics.metaPixel
      )
        await c.query(
          'INSERT INTO outbox(id,order_id,payload,state,created_at) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING',
          [
            `${id}-purchase`,
            id,
            JSON.stringify({
              event_name: 'Purchase',
              event_time: Math.floor(Date.now() / 1000),
              event_id: `${id}-purchase`,
              action_source: 'website',
              custom_data: {
                currency: 'BRL',
                value: (order.quote.adjustedCents ?? order.quote.totalCents) / 100,
              },
            }),
            'pending',
            at,
          ],
        );
    }
    order.updatedAt = at;
    await c.query('UPDATE orders SET status=?,payload=? WHERE id=?', [
      order.status,
      JSON.stringify(order),
      id,
    ]);
    if (JSON.stringify(previous.quote) !== JSON.stringify(order.quote))
      await c.query('INSERT INTO quotes(id,order_id,payload,created_at,actor) VALUES(?,?,?,?,?)', [
        randomUUID(),
        id,
        JSON.stringify(order.quote),
        at,
        actor,
      ]);
    await audit(c, actor, 'order.updated', { id, before: previous, after: order });
    return order;
  });
}
