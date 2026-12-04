import 'server-only';
import { randomUUID } from 'node:crypto';
import type { Catalog, Event, Order, Settings } from '../lib/types';
import { ensureDb, transaction, type Connection } from './database';
import { seedCatalog, seedSettings } from './seed-data';
let seedReady: Promise<void> | undefined;
export async function seed() {
  await ensureDb();
  await transaction(async (c) => {
    const catalog = seedCatalog();
    // Batch the defaults so a remote database needs one round trip per table, not per row.
    await c.query(
      `INSERT INTO products(id,name,image,active) VALUES ${catalog.products.map(() => '(?,?,?,?)').join(',')} ON CONFLICT(id) DO NOTHING`,
      catalog.products.flatMap((p) => [p.id, p.name, p.image, +p.active]),
    );
    await c.query(
      `INSERT INTO skus(id,product_id,volume_ml,price_cents,sugar,active,available) VALUES ${catalog.skus.map(() => '(?,?,?,?,?,?,?)').join(',')} ON CONFLICT(id) DO NOTHING`,
      catalog.skus.flatMap((s) => [
        s.id,
        s.productId,
        s.volumeMl,
        s.priceCents,
        s.sugar,
        +s.active,
        +s.available,
      ]),
    );
    const existingPackages = new Set((await c.query('SELECT id FROM packages')).map((p) => p.id));
    const missingPackages = catalog.packages.filter((p) => !existingPackages.has(p.id));
    if (missingPackages.length) {
      await c.query(
        `INSERT INTO packages(id,name,guests,price_cents,active,image) VALUES ${missingPackages.map(() => '(?,?,?,?,?,?)').join(',')}`,
        missingPackages.flatMap((p) => [p.id, p.name, p.guests, p.priceCents, +p.active, p.image]),
      );
      const items = missingPackages.flatMap((p) => p.items.map((i) => [p.id, i.skuId, i.quantity]));
      await c.query(
        `INSERT INTO package_items(package_id,sku_id,quantity) VALUES ${items.map(() => '(?,?,?)').join(',')}`,
        items.flat(),
      );
    }
    await c.query('INSERT INTO settings(id,payload) VALUES(?,?) ON CONFLICT(id) DO NOTHING', [
      'campaign',
      JSON.stringify(seedSettings()),
    ]);
    await c.query(
      'INSERT INTO price_tables(id,source_year) VALUES(?,?) ON CONFLICT(id) DO NOTHING',
      ['catalog-2025', 2025],
    );
  });
}
export async function init() {
  seedReady ??= seed();
  await seedReady;
}
export async function readCatalog(conn?: Connection): Promise<Catalog> {
  await init();
  const c = conn ?? (await ensureDb());
  const [products, skus, packages, items] = await Promise.all([
    c.query('SELECT * FROM products'),
    c.query('SELECT * FROM skus'),
    c.query('SELECT * FROM packages'),
    c.query('SELECT * FROM package_items'),
  ]);
  return {
    products: products.map((p) => ({ id: p.id, name: p.name, image: p.image, active: !!p.active })),
    skus: skus.map((s) => ({
      id: s.id,
      productId: s.product_id,
      volumeMl: s.volume_ml,
      priceCents: s.price_cents,
      image: s.image ?? null,
      sugar: s.sugar,
      active: !!s.active,
      available: !!s.available,
    })),
    packages: packages
      .map((p) => ({
        id: p.id,
        name: p.name,
        guests: p.guests,
        priceCents: p.price_cents,
        active: !!p.active,
        image: p.image,
        items: items
          .filter((i) => i.package_id === p.id)
          .map((i) => ({ skuId: i.sku_id, quantity: i.quantity })),
      }))
      .sort((a, b) => a.guests - b.guests),
  };
}
export async function readSettings(conn?: Connection): Promise<Settings> {
  await init();
  const c = conn ?? (await ensureDb());
  const rows = await c.query('SELECT payload FROM settings WHERE id=?', ['campaign']);
  return JSON.parse(rows[0].payload);
}
export async function readOrders(conn?: Connection): Promise<Order[]> {
  await init();
  const c = conn ?? (await ensureDb());
  return (await c.query('SELECT payload FROM orders ORDER BY created_at DESC')).map((r) =>
    JSON.parse(r.payload),
  );
}
export async function readEvents(): Promise<Event[]> {
  await init();
  return (await (await ensureDb()).query('SELECT payload FROM events ORDER BY at')).map((r) =>
    JSON.parse(r.payload),
  );
}
export async function insertEvent(c: Connection, event: Event) {
  await c.query(
    'INSERT INTO sessions(id,visitor_id,started_at,attribution) VALUES(?,?,?,?) ON CONFLICT(id) DO NOTHING',
    [event.sessionId, event.visitorId, event.at, JSON.stringify(event.attribution)],
  );
  await c.query(
    'INSERT INTO events(id,name,at,visitor_id,session_id,order_id,payload) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING',
    [
      event.id,
      event.name,
      event.at,
      event.visitorId,
      event.sessionId,
      event.orderId,
      JSON.stringify(event),
    ],
  );
}
export async function audit(c: Connection, actor: string, action: string, data: unknown) {
  await c.query('INSERT INTO audit(id,at,actor,action,payload) VALUES(?,?,?,?,?)', [
    randomUUID(),
    new Date().toISOString(),
    actor,
    action,
    JSON.stringify(data),
  ]);
}
export async function saveSettings(settings: Settings, actor: string) {
  await init();
  await transaction(async (c) => {
    const before = await readSettings(c);
    await c.query('UPDATE settings SET payload=? WHERE id=?', [
      JSON.stringify(settings),
      'campaign',
    ]);
    if (settings.pricingApproved && !before.pricingApproved)
      await c.query('UPDATE price_tables SET approved_at=?,approved_by=? WHERE id=?', [
        new Date().toISOString(),
        actor,
        'catalog-2025',
      ]);
    await audit(c, actor, 'settings.updated', { before, after: settings });
  });
}
export async function saveCatalog(catalog: Catalog, actor: string) {
  await init();
  await transaction(async (c) => {
    const before = await readCatalog(c);
    const settings = await readSettings(c);
    settings.pricingApproved = false;
    await c.query('UPDATE settings SET payload=? WHERE id=?', [
      JSON.stringify(settings),
      'campaign',
    ]);
    await c.query('UPDATE price_tables SET approved_at=NULL,approved_by=NULL WHERE id=?', [
      'catalog-2025',
    ]);
    for (const p of catalog.products)
      await c.query(
        'INSERT INTO products(id,name,image,active) VALUES(?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,image=excluded.image,active=excluded.active',
        [p.id, p.name, p.image, +p.active],
      );
    for (const s of catalog.skus) {
      const previous = before.skus.find((x) => x.id === s.id);
      await c.query(
        'INSERT INTO skus(id,product_id,volume_ml,price_cents,sugar,active,available,image) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET product_id=excluded.product_id,volume_ml=excluded.volume_ml,price_cents=excluded.price_cents,sugar=excluded.sugar,active=excluded.active,available=excluded.available,image=excluded.image',
        [
          s.id,
          s.productId,
          s.volumeMl,
          s.priceCents,
          s.sugar,
          +s.active,
          +s.available,
          s.image ?? null,
        ],
      );
      if (!previous || previous.priceCents !== s.priceCents)
        await c.query(
          'INSERT INTO price_history(id,sku_id,old_cents,new_cents,at,actor) VALUES(?,?,?,?,?,?)',
          [
            randomUUID(),
            s.id,
            previous?.priceCents ?? null,
            s.priceCents,
            new Date().toISOString(),
            actor,
          ],
        );
    }
    for (const p of catalog.packages) {
      await c.query(
        'INSERT INTO packages(id,name,guests,price_cents,active,image) VALUES(?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,guests=excluded.guests,price_cents=excluded.price_cents,active=excluded.active,image=excluded.image',
        [p.id, p.name, p.guests, p.priceCents, +p.active, p.image],
      );
      await c.query('DELETE FROM package_items WHERE package_id=?', [p.id]);
      for (const i of p.items)
        await c.query('INSERT INTO package_items(package_id,sku_id,quantity) VALUES(?,?,?)', [
          p.id,
          i.skuId,
          i.quantity,
        ]);
    }
    await audit(c, actor, 'catalog.updated', { before, after: catalog });
  });
}
