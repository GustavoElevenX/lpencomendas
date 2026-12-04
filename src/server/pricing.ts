import 'server-only';
import type { Catalog, Line, Quote, Settings } from '../lib/types';
import { mergeLines, sameComposition } from '../lib/recommendation';
export function priceOrder(
  catalog: Catalog,
  settings: Settings,
  lines: Line[],
  packageId: string | null,
  mode: 'pickup' | 'delivery',
  district = '',
): Quote {
  if (!lines.length) throw new Error('Adicione pelo menos um produto.');
  const items = mergeLines(lines).map((line) => {
    const s = catalog.skus.find((s) => s.id === line.skuId);
    const p = catalog.products.find((p) => p.id === s?.productId);
    if (!s || !p || !s.active || !s.available || !p.active)
      throw new Error('Um produto da encomenda está indisponível. Revise os sabores.');
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 10000)
      throw new Error('Quantidade inválida.');
    return {
      skuId: s.id,
      name: p.name,
      volumeMl: s.volumeMl,
      sugar: s.sugar,
      quantity: line.quantity,
      unitCents: s.priceCents,
    };
  });
  const reference = catalog.packages.find((p) => p.id === packageId);
  const fixed = !!reference && reference.active && sameComposition(lines, reference.items);
  if (reference && !reference.active)
    throw new Error('Este pacote está indisponível. Personalize sua encomenda.');
  const subtotalCents = fixed
    ? reference!.priceCents
    : items.reduce((s, i) => s + i.unitCents * i.quantity, 0);
  const five = items.reduce((s, i) => s + (i.volumeMl === 5000 ? i.quantity : 0), 0);
  const units = items.reduce((s, i) => s + i.quantity, 0);
  const discounts = fixed
    ? []
    : settings.discounts
        .filter((d) => d.active && d.approved && units >= d.minItems && five >= d.minFiveLiters)
        .sort(
          (a, b) =>
            b.priority - a.priority || b.basisPoints - a.basisPoints || a.id.localeCompare(b.id),
        );
  const rule = discounts[0];
  const basis =
    rule?.scope === 'five-liter'
      ? items.filter((i) => i.volumeMl === 5000).reduce((s, i) => s + i.unitCents * i.quantity, 0)
      : subtotalCents;
  const discountCents = rule ? Math.floor((basis * rule.basisPoints + 5000) / 10000) : 0;
  const deliveryCents =
    mode === 'pickup'
      ? 0
      : (settings.deliveryRegions.find(
          (r) => r.district.toLocaleLowerCase('pt-BR') === district.toLocaleLowerCase('pt-BR'),
        )?.feeCents ?? null);
  return {
    subtotalCents,
    discountCents,
    discountId: rule?.id ?? null,
    afterDiscountCents: subtotalCents - discountCents,
    deliveryCents,
    totalCents: subtotalCents - discountCents + (deliveryCents ?? 0),
    partial: deliveryCents === null,
    pricingPending: !settings.pricingApproved,
    fixedPackage: fixed,
    adjustedCents: null,
    approvedBy: null,
    items,
  };
}
