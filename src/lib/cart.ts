import type { Line } from './types';
import { local } from './storage';

export type Cart = {
  occasion: string;
  guests: number | null;
  items: Line[];
  packageId: string | null;
  type: 'pf' | 'pj';
  key: string;
  preferences: string[];
};

export const emptyCart: Cart = {
  occasion: '',
  guests: null,
  items: [],
  packageId: null,
  type: 'pf',
  key: '',
  preferences: [],
};

export function readCart(): Cart {
  let saved: Partial<Cart> = {};
  try {
    const raw = JSON.parse(local.getItem('mix-cart-v1') || 'null');
    if (
      raw &&
      Array.isArray(raw.items) &&
      raw.items.every(
        (i: Line) =>
          i &&
          typeof i.skuId === 'string' &&
          Number.isInteger(i.quantity) &&
          i.quantity > 0 &&
          i.quantity <= 10000 &&
          (i.sugar === undefined || i.sugar === 'with' || i.sugar === 'without'),
      )
    ) {
      saved = {
        occasion: typeof raw.occasion === 'string' ? raw.occasion : '',
        guests: Number.isInteger(raw.guests) && raw.guests > 0 ? raw.guests : null,
        items: raw.items.map((i: Line) => ({
          skuId: i.skuId,
          quantity: i.quantity,
          ...(i.sugar ? { sugar: i.sugar } : {}),
        })),
        packageId: typeof raw.packageId === 'string' ? raw.packageId : null,
        type: raw.type === 'pj' ? 'pj' : 'pf',
        key: typeof raw.key === 'string' && /^[0-9a-f-]{36}$/.test(raw.key) ? raw.key : undefined,
        preferences: Array.isArray(raw.preferences)
          ? raw.preferences.filter((p: unknown) => typeof p === 'string')
          : [],
      };
    }
  } catch {}
  return { ...emptyCart, ...saved, key: saved.key || crypto.randomUUID() };
}
