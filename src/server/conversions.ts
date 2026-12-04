import 'server-only';
import { createHash } from 'node:crypto';
import { ensureDb, transaction } from './database';
import { audit, init, readSettings } from './repository';
import type { Order } from '../lib/types';
import { confirmedStatuses } from '../lib/types';
export async function conversionStatus() {
  await init();
  const rows = await (
    await ensureDb()
  ).query('SELECT state, COUNT(*) AS count FROM outbox GROUP BY state');
  return Object.fromEntries(rows.map((r) => [r.state, Number(r.count)]));
}
export async function dispatchConversions(actor: string) {
  await init();
  const settings = await readSettings();
  if (
    !settings.analytics.capi ||
    !settings.analytics.confirmedConversion ||
    !settings.analytics.metaPixel ||
    !process.env.META_CAPI_TOKEN
  )
    throw new Error(
      'Configure Pixel, token CAPI e autorização de conversões confirmadas antes de enviar.',
    );
  const jobs = await transaction(async (c) => {
    const rows = await c.query(
      "SELECT * FROM outbox WHERE state IN ('pending','failed') AND attempts<5 ORDER BY created_at LIMIT 20",
    );
    for (const r of rows)
      await c.query("UPDATE outbox SET state='sending',attempts=attempts+1 WHERE id=?", [r.id]);
    return rows;
  });
  let sent = 0,
    failed = 0,
    skipped = 0;
  for (const job of jobs) {
    const db = await ensureDb();
    const row = (await db.query('SELECT payload FROM orders WHERE id=?', [job.order_id]))[0];
    const order: Order | undefined = row ? JSON.parse(row.payload) : undefined;
    let state = 'skipped';
    if (order && order.consent && order.visitorId && confirmedStatuses.includes(order.status)) {
      const event = JSON.parse(job.payload);
      event.action_source = 'other';
      event.user_data = {
        external_id: [createHash('sha256').update(order.visitorId).digest('hex')],
      };
      try {
        const response = await fetch(
          `https://graph.facebook.com/v25.0/${settings.analytics.metaPixel}/events`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ data: [event], access_token: process.env.META_CAPI_TOKEN }),
            signal: AbortSignal.timeout(10000),
          },
        );
        const result = await response.json();
        state = response.ok && result.events_received === 1 ? 'sent' : 'failed';
      } catch {
        state = 'failed';
      }
    }
    await transaction(async (c) => {
      await c.query('UPDATE outbox SET state=? WHERE id=?', [state, job.id]);
      await audit(c, actor, 'conversion.dispatch', { id: job.id, state });
    });
    if (state === 'sent') sent++;
    else if (state === 'failed') failed++;
    else skipped++;
  }
  return { sent, failed, skipped };
}
