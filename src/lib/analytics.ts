import type { Attribution, Event, Order } from '../lib/types';
import { confirmedStatuses } from '../lib/types';
export function cleanAttribution(a: Attribution): Attribution {
  const out: Attribution = {};
  for (const [k, v] of Object.entries(a)) {
    if (
      !v ||
      typeof v !== 'string' ||
      ![
        'utm_source',
        'utm_medium',
        'utm_campaign',
        'utm_content',
        'utm_term',
        'referrer',
        'device',
        'entryPage',
      ].includes(k)
    )
      continue;
    if (k === 'referrer') {
      try {
        out.referrer = new URL(v).origin;
      } catch {}
      continue;
    }
    if (k === 'entryPage') {
      out.entryPage = v.startsWith('/encomenda') ? '/encomenda' : '/';
      continue;
    }
    if (/@|\d{8,}/.test(v)) continue;
    out[k as keyof Attribution] = v.replace(/[^\p{L}\p{N}_. /-]/gu, '').slice(0, 100);
  }
  return out;
}
const count = (e: Event[], name: string) =>
  new Set(e.filter((x) => x.name === name).map((x) => x.sessionId)).size;
export function metrics(orders: Order[], events: Event[]) {
  const confirmed = orders.filter((o) => confirmedStatuses.includes(o.status));
  const potential = orders.filter((o) => o.status !== 'Cancelado');
  const revenue = confirmed.reduce((s, o) => s + (o.quote.adjustedCents ?? o.quote.totalCents), 0);
  const visitors = new Set(events.map((e) => e.visitorId)).size;
  const sessions = new Set(events.map((e) => e.sessionId)).size;
  const cohort = new Set(events.filter((e) => e.name === 'page_view').map((e) => e.visitorId));
  let previous = cohort;
  const stages = [{ name: 'Visitantes', count: cohort.size }];
  const step = (name: string, ids: (string | undefined)[]) => {
    const reached = new Set(ids.filter((id): id is string => !!id && previous.has(id)));
    stages.push({ name, count: reached.size });
    previous = reached;
  };
  step(
    'Encomendas iniciadas',
    events.filter((e) => e.name === 'order_started').map((e) => e.visitorId),
  );
  step(
    'Encomendas montadas',
    events.filter((e) => e.name === 'order_builder_completed').map((e) => e.visitorId),
  );
  step(
    'Solicitações salvas',
    orders.filter((o) => o.consent).map((o) => o.visitorId),
  );
  step(
    'WhatsApp',
    orders.filter((o) => o.consent && o.whatsappClicks > 0).map((o) => o.visitorId),
  );
  step(
    'Vendas confirmadas',
    confirmed.filter((o) => o.consent && o.whatsappClicks > 0).map((o) => o.visitorId),
  );
  return {
    visitors,
    sessions,
    views: events.filter((e) => e.name === 'page_view').length,
    started: count(events, 'order_started'),
    recommendations: events.filter((e) => e.name === 'recommendation_generated').length,
    packages: events.filter((e) => e.name === 'package_selected').length,
    built: count(events, 'order_builder_completed'),
    saved: orders.length,
    whatsapp: orders.filter((o) => o.whatsappClicks > 0).length,
    confirmed: confirmed.length,
    cancelled: orders.filter((o) => o.status === 'Cancelado').length,
    requestedMl: orders.reduce((s, o) => s + o.volumeMl, 0),
    confirmedMl: confirmed.reduce((s, o) => s + o.volumeMl, 0),
    potentialCents: potential.reduce(
      (s, o) => s + (o.quote.adjustedCents ?? o.quote.totalCents),
      0,
    ),
    revenueCents: revenue,
    averageCents: confirmed.length ? Math.round(revenue / confirmed.length) : 0,
    stages: stages.map((s, i) => ({
      ...s,
      rate: i && stages[i - 1].count ? s.count / stages[i - 1].count : null,
    })),
  };
}
export function production(orders: Order[], date: string) {
  const day = orders.filter((o) => o.schedule.date === date);
  const confirmed = day.filter((o) => confirmedStatuses.includes(o.status));
  const map = new Map<
    string,
    {
      flavor: string;
      volumeMl: number;
      sugar: string;
      quantity: number;
      liters: number;
      store: string;
      time: string;
    }
  >();
  for (const o of confirmed)
    for (const i of o.quote.items) {
      const store = o.schedule.mode === 'delivery' ? 'Entrega' : o.schedule.storeId;
      const key = [i.skuId, i.sugar, store, o.schedule.time].join('|');
      const row = map.get(key) || {
        flavor: i.name,
        volumeMl: i.volumeMl,
        sugar: i.sugar,
        quantity: 0,
        liters: 0,
        store,
        time: o.schedule.time,
      };
      row.quantity += i.quantity;
      row.liters += (i.quantity * i.volumeMl) / 1000;
      map.set(key, row);
    }
  return {
    confirmed,
    pending: day.filter((o) => !confirmedStatuses.includes(o.status) && o.status !== 'Cancelado'),
    rows: [...map.values()],
    volumeMl: confirmed.reduce((s, o) => s + o.volumeMl, 0),
    awaitingPreparation: confirmed.filter((o) => ['Confirmado', 'Em preparação'].includes(o.status))
      .length,
  };
}
export function commercialIntelligence(orders: Order[]) {
  const aggregate = (key: (o: Order) => string) =>
    Object.entries(
      orders.reduce<Record<string, number>>((a, o) => {
        const k = key(o) || 'Não informado';
        a[k] = (a[k] || 0) + 1;
        return a;
      }, {}),
    ).sort((a, b) => b[1] - a[1]);
  const flavorMap = new Map<
    string,
    {
      name: string;
      requestedMl: number;
      confirmedMl: number;
      units: number;
      confirmedUnits: number;
    }
  >();
  const sizes: Record<string, number> = {};
  for (const o of orders) {
    for (const i of o.quote.items) {
      const row = flavorMap.get(i.name) || {
        name: i.name,
        requestedMl: 0,
        confirmedMl: 0,
        units: 0,
        confirmedUnits: 0,
      };
      row.requestedMl += i.volumeMl * i.quantity;
      row.units += i.quantity;
      if (confirmedStatuses.includes(o.status)) {
        row.confirmedMl += i.volumeMl * i.quantity;
        row.confirmedUnits += i.quantity;
      }
      flavorMap.set(i.name, row);
      sizes[i.volumeMl] = (sizes[i.volumeMl] || 0) + i.quantity;
    }
  }
  return {
    flavors: [...flavorMap.values()].sort((a, b) => b.requestedMl - a.requestedMl),
    sizes: Object.entries(sizes),
    occasions: aggregate((o) => o.occasion),
    stores: aggregate((o) => o.schedule.storeId),
    dates: aggregate((o) => o.schedule.date),
    types: aggregate((o) => o.customer.type),
    modes: aggregate((o) => o.schedule.mode),
    sources: aggregate((o) => o.attribution.utm_source || 'Direto'),
    packages: aggregate((o) => o.packageId || 'Personalizada'),
    hours: aggregate((o) => o.schedule.time),
    campaigns: aggregate((o) => o.attribution.utm_campaign || 'Sem campanha').map(
      ([name, total]) => ({
        name,
        total,
        confirmed: orders.filter(
          (o) =>
            (o.attribution.utm_campaign || 'Sem campanha') === name &&
            confirmedStatuses.includes(o.status),
        ).length,
      }),
    ),
    averageGuests: orders.filter((o) => o.guests).length
      ? orders.reduce((s, o) => s + (o.guests || 0), 0) / orders.filter((o) => o.guests).length
      : 0,
  };
}
export function csv(rows: unknown[][]) {
  return (
    '\uFEFF' +
    rows
      .map((row) =>
        row
          .map((v) => {
            let s = String(v ?? '');
            if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
            return '"' + s.replaceAll('"', '""') + '"';
          })
          .join(';'),
      )
      .join('\r\n')
  );
}
