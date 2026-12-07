import type { Line, PublicSku } from './types';

export type SugarChoice = { sugar: NonNullable<Line['sugar']>; sku: PublicSku };
export function sugarChoices(skus: PublicSku[], volumeMl: number): SugarChoice[] {
  const variants = skus.filter((s) => s.active && s.volumeMl === volumeMl);
  const explicit = variants.filter((s) => s.sugar !== 'unspecified');
  if (explicit.length)
    return (['with', 'without'] as const).flatMap((sugar) => {
      const sku = explicit.find((s) => s.available && s.sugar === sugar);
      return sku ? [{ sugar, sku }] : [];
    });
  const sku = variants.find((s) => s.available);
  return sku
    ? [
        { sugar: 'with', sku },
        { sugar: 'without', sku },
      ]
    : [];
}

export function availableVolumes(skus: PublicSku[]) {
  return [...new Set(skus.filter((s) => s.active).map((s) => s.volumeMl))]
    .filter((volume) => sugarChoices(skus, volume).length)
    .sort((a, b) => a - b);
}
