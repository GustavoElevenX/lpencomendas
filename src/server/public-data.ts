import 'server-only';
import type { Catalog, PublicCatalog, PublicSettings, Settings } from '../lib/types';
import { campaignImages, productImages } from '../lib/media-assets';
export function publicCatalog(c: Catalog): PublicCatalog {
  return {
    products: c.products
      .filter((p) => p.active)
      .map((p) => ({ ...p, image: p.image || productImages[p.id] || null })),
    skus: c.skus.filter((s) => s.active).map(({ priceCents, ...s }) => s),
    packages: c.packages
      .filter((p) => p.active)
      .map(({ priceCents, ...p }) => ({
        ...p,
        available: p.items.every((i) =>
          c.skus.some(
            (s) =>
              s.id === i.skuId &&
              s.active &&
              s.available &&
              c.products.some((p) => p.id === s.productId && p.active),
          ),
        ),
      })),
  };
}
export function publicSettings(s: Settings): PublicSettings {
  return {
    maxGuests: s.maxGuests,
    consumptionMl: s.consumptionMl,
    minLeadHours: s.minLeadHours,
    campaignEnd: s.campaignEnd,
    blockedDates: s.blockedDates,
    holidays: s.holidays,
    hours: s.hours,
    specialHours: s.specialHours,
    requireDocument: s.requireDocument,
    brand: {
      ...s.brand,
      logo: s.brand.logo || campaignImages.logo,
      hero: s.brand.hero || campaignImages.hero,
      corporate: s.brand.corporate || campaignImages.corporate,
    },
    stores: s.stores.filter((p) => p.active && p.approved),
    deliveryDistricts: s.deliveryRegions.map((r) => r.district),
    tracking: { ga4: s.analytics.ga4, metaPixel: s.analytics.metaPixel },
  };
}
