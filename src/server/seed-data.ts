import 'server-only';
import type { Catalog, Settings } from '../lib/types';
import { DEFAULT_WHATSAPP } from '../lib/whatsapp';
import { DEFAULT_META_PIXEL_ID } from '../lib/tracking-config';
const rows: [string, string, (number | null)[]][] = [
  ['abacaxi', 'Abacaxi', [null, 699, 2049, 3999, 8499]],
  ['abacaxi-hortela', 'Abacaxi com Hortelã', [null, 699, 2049, 3999, 8499]],
  ['acerola', 'Acerola', [449, 649, 1699, 2999, 6999]],
  ['caja', 'Cajá', [null, 699, 1799, 3299, 7999]],
  ['caju', 'Caju', [449, 649, 1699, 2999, 6999]],
  ['agua-coco', 'Água de Coco', [null, 649, 1999, 3899, 8499]],
  ['cupuacu', 'Cupuaçu', [null, 699, 1799, 3299, 7999]],
  ['detox', 'Detox', [null, 699, 2049, 3999, 8999]],
  ['goiaba', 'Goiaba', [449, 649, 1699, 2999, 6999]],
  ['graviola', 'Graviola', [null, 699, 1799, 3299, 7999]],
  ['laranja', 'Laranja', [549, 799, 2049, 3999, 9499]],
  ['maracuja', 'Maracujá', [499, 699, 1799, 3299, 7999]],
  ['morangola', 'Morangola', [499, 799, 2049, 3999, 8999]],
  ['tamarindo', 'Tamarindo', [null, 649, 1699, 2999, 6999]],
  ['uva', 'Uva', [499, 699, 1799, 3299, 7999]],
  ['verao', 'Verão', [null, 699, 2049, 3999, 8999]],
];
const pack = (guests: number, priceCents: number, pairs: [string, number][]) => ({
  id: `p${guests}`,
  name: `Celebração para ${guests}`,
  guests,
  priceCents,
  active: true,
  image: null,
  items: pairs.map(([id, quantity]) => ({ skuId: `${id}-5000`, quantity })),
});
export function seedCatalog(): Catalog {
  return {
    products: rows.map(([id, name]) => ({ id, name, image: null, active: true })),
    skus: rows.flatMap(([id, , prices]) =>
      prices.flatMap((priceCents, i) =>
        priceCents === null
          ? []
          : [
              {
                id: `${id}-${[200, 300, 1000, 2000, 5000][i]}`,
                productId: id,
                volumeMl: [200, 300, 1000, 2000, 5000][i],
                priceCents,
                sugar: 'unspecified' as const,
                active: true,
                available: true,
              },
            ],
      ),
    ),
    packages: [
      pack(25, 17203, [
        ['laranja', 1],
        ['morangola', 1],
      ]),
      pack(50, 33476, [
        ['laranja', 2],
        ['maracuja', 1],
        ['morangola', 1],
      ]),
      pack(100, 63697, [
        ['laranja', 2],
        ['maracuja', 2],
        ['morangola', 1],
        ['cupuacu', 1],
        ['caja', 1],
        ['abacaxi-hortela', 1],
      ]),
      pack(150, 94848, [
        ['laranja', 3],
        ['maracuja', 3],
        ['morangola', 2],
        ['cupuacu', 1],
        ['caja', 1],
        ['abacaxi-hortela', 1],
        ['acerola', 1],
      ]),
    ],
  };
}
export function seedSettings(): Settings {
  return {
    whatsapp: DEFAULT_WHATSAPP,
    pricingApproved: false,
    maxGuests: 10000,
    consumptionMl: 400,
    minLeadHours: 48,
    campaignEnd: null,
    priorityFlavors: [
      'laranja',
      'morangola',
      'maracuja',
      'goiaba',
      'cupuacu',
      'caja',
      'abacaxi-hortela',
      'acerola',
    ],
    stores: [
      {
        id: 'cohama',
        name: 'Cohama',
        address: 'Rua Irmã Alzira Dantas, nº 4.',
        phone: '(98) 99246-1693',
        active: true,
        approved: true,
      },
      {
        id: 'vinhais',
        name: 'Vinhais',
        address: 'Rua do Arame, Quadra 53.',
        phone: '(98) 99246-3136',
        active: true,
        approved: true,
      },
      {
        id: 'calhau',
        name: 'Golden',
        address: 'Golden Shopping, Subsolo Aquário 2.',
        phone: '(98) 98885-8902',
        active: true,
        approved: true,
      },
      {
        id: 'cohatrac',
        name: 'Cohatrac',
        address: 'Av. Contorno Norte, 58 C — Cohatrac III.',
        phone: '(98) 99246-1939',
        active: true,
        approved: true,
      },
    ],
    blockedDates: [],
    holidays: [],
    hours: {},
    specialHours: {},
    capacity: {},
    deliveryRegions: [],
    requireDocument: false,
    discounts: [
      {
        id: 'combination-5',
        name: 'Catálogo 2025 — combinação 5%',
        approved: false,
        active: false,
        basisPoints: 500,
        minItems: 1,
        minFiveLiters: 0,
        scope: 'all',
        priority: 1,
      },
      {
        id: 'five-liter-15',
        name: 'Catálogo 2025 — cinco ou mais garrafas de 5L',
        approved: false,
        active: false,
        basisPoints: 1500,
        minItems: 5,
        minFiveLiters: 5,
        scope: 'five-liter',
        priority: 2,
      },
    ],
    brand: {
      primary: '#ad2535',
      accent: '#ffe69a',
      logo: null,
      hero: null,
      corporate: null,
      natal: null,
      reveillon: null,
      campaignLogo: null,
      headingFont: 'fraunces',
      headline: 'Grandes momentos merecem grandes sabores.',
      subtitle:
        'Do encontro entre amigos à confraternização da sua empresa, da ceia de Natal à virada do ano. Celebre com quem importa e surpreenda seus convidados com os sucos naturais da Casa de Sucos Mix.',
      finalHeadline: 'Os melhores momentos do ano merecem um sabor especial.',
    },
    analytics: {
      ga4: '',
      metaPixel: DEFAULT_META_PIXEL_ID,
      capi: false,
      confirmedConversion: false,
    },
  };
}
