import type { Line, PublicCatalog } from './types';
export function lineKey(line: Pick<Line, 'skuId' | 'sugar'>) {
  return JSON.stringify([line.skuId, line.sugar || 'unspecified']);
}
export function mergeLines(items: Line[]): Line[] {
  const map = new Map<string, Line>();
  for (const x of items) {
    const key = lineKey(x);
    map.set(key, {
      skuId: x.skuId,
      quantity: (map.get(key)?.quantity || 0) + x.quantity,
      ...(x.sugar ? { sugar: x.sugar } : {}),
    });
  }
  return [...map.values()].sort((a, b) => lineKey(a).localeCompare(lineKey(b)));
}
export function sameComposition(a: Line[], b: Line[]) {
  return JSON.stringify(mergeLines(a)) === JSON.stringify(mergeLines(b));
}
export function replaceLine(items: Line[], previous: Line, next: Line) {
  const updated = mergeLines([
    ...items.filter((item) => lineKey(item) !== lineKey(previous)),
    next,
  ]);
  if (updated.some((item) => item.quantity > 10000))
    throw new Error(
      'A quantidade excede o limite por item. Reduza antes de trocar a opção de açúcar.',
    );
  return updated;
}
export function orderVolume(items: Line[], skus: PublicCatalog['skus']) {
  const byId = new Map(skus.map((s) => [s.id, s]));
  return items.reduce((n, i) => n + (byId.get(i.skuId)?.volumeMl || 0) * i.quantity, 0);
}
export function recommend(
  catalog: PublicCatalog,
  guests: number,
  consumptionMl = 400,
  maxGuests = 10000,
  priorities: string[] = ['laranja', 'morangola', 'maracuja', 'goiaba'],
  preferences: string[] = [],
  alternative = 0,
) {
  if (!Number.isInteger(guests) || guests < 1 || guests > Math.min(maxGuests, 10000))
    throw new Error(`Informe de 1 a ${maxGuests} convidados.`);
  if (
    !Number.isInteger(consumptionMl) ||
    consumptionMl < 100 ||
    consumptionMl > 2000 ||
    consumptionMl % 100 !== 0
  )
    throw new Error('Consumo configurado inválido.');
  const targetMl = guests * consumptionMl;
  const available = catalog.skus.filter(
    (s) =>
      s.active &&
      s.available &&
      catalog.products.some((p) => p.id === s.productId && p.active) &&
      (!preferences.length || preferences.includes(s.productId)),
  );
  const official = catalog.packages.find(
    (p) =>
      p.guests === guests &&
      p.active &&
      p.available &&
      orderVolume(p.items, catalog.skus) >= targetMl &&
      p.items.every((i) => available.some((s) => s.id === i.skuId)),
  );
  if (official && alternative === 0)
    return {
      items: official.items.map((i) => ({ ...i })),
      packageId: official.id,
      targetMl,
      volumeMl: orderVolume(official.items, catalog.skus),
    };
  if (!available.length)
    throw new Error(
      'Não há combinações disponíveis para essas preferências. Escolha outros sabores.',
    );
  // Global integer DP: minimum overfill, then minimum packaging count. Typed arrays
  // keep the maximum configured volume bounded to about 1.6 MB, without greedy tails.
  const volumes = [...new Set(available.map((s) => s.volumeMl))].sort((a, b) => b - a);
  const max = volumes[0];
  const unit = 100;
  const limit = Math.ceil((targetMl + max) / unit);
  const counts = new Int32Array(limit + 1).fill(2147483647);
  const predecessor = new Int32Array(limit + 1);
  counts[0] = 0;
  let matched = 0;
  for (let total = 1; total <= limit; total++) {
    for (const volume of volumes) {
      const previous = total - volume / unit;
      if (previous >= 0 && counts[previous] + 1 < counts[total]) {
        counts[total] = counts[previous] + 1;
        predecessor[total] = volume / unit;
      }
    }
    if (total >= Math.ceil(targetMl / unit) && predecessor[total]) {
      matched = total;
      break;
    }
  }
  if (!matched)
    throw new Error('Não foi possível sugerir embalagens disponíveis. Monte manualmente.');
  const packaging: number[] = [];
  while (matched > 0) {
    const volume = predecessor[matched];
    packaging.push(volume * unit);
    matched -= volume;
  }
  packaging.sort((a, b) => b - a);
  const ranks = [...new Set([...priorities, ...available.map((s) => s.productId)])];
  const ordered = [
    ...ranks.slice(alternative % ranks.length),
    ...ranks.slice(0, alternative % ranks.length),
  ];
  const used = new Map<string, number>();
  const items = packaging.map((v) => {
    const candidates = available
      .filter((s) => s.volumeMl === v)
      .sort(
        (a, b) =>
          (used.get(a.productId) || 0) - (used.get(b.productId) || 0) ||
          ordered.indexOf(a.productId) - ordered.indexOf(b.productId) ||
          a.id.localeCompare(b.id),
      );
    const chosen = candidates[0];
    used.set(chosen.productId, (used.get(chosen.productId) || 0) + v);
    return { skuId: chosen.id, quantity: 1 };
  });
  const merged = mergeLines(items);
  if (merged.some((i) => i.quantity > 10000))
    throw new Error(
      'A combinação excede o limite técnico de embalagens por sabor. Amplie as opções de tamanho ou de sabores.',
    );
  return { items: merged, packageId: null, targetMl, volumeMl: orderVolume(merged, catalog.skus) };
}
