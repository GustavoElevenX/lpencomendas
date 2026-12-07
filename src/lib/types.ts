import type { PaymentMethod } from './payment';
export type Sugar = 'unspecified' | 'with' | 'without';
export type Product = { id: string; name: string; image: string | null; active: boolean };
export type Sku = {
  id: string;
  productId: string;
  volumeMl: number;
  sugar: Sugar;
  priceCents: number;
  image?: string | null;
  active: boolean;
  available: boolean;
};
export type Line = { skuId: string; quantity: number; sugar?: Exclude<Sugar, 'unspecified'> };
export type Package = {
  id: string;
  name: string;
  guests: number;
  priceCents: number;
  active: boolean;
  image: string | null;
  items: Line[];
};
export type Catalog = { products: Product[]; skus: Sku[]; packages: Package[] };
export type PublicSku = Omit<Sku, 'priceCents'>;
export type PublicPackage = Omit<Package, 'priceCents'> & { available: boolean };
export type PublicCatalog = { products: Product[]; skus: PublicSku[]; packages: PublicPackage[] };
export type Store = {
  id: string;
  name: string;
  address: string;
  phone: string;
  active: boolean;
  approved: boolean;
  image?: string | null;
};
export type Discount = {
  id: string;
  name: string;
  approved: boolean;
  active: boolean;
  basisPoints: number;
  minItems: number;
  minFiveLiters: number;
  scope: 'all' | 'five-liter';
  priority: number;
};
export type Settings = {
  whatsapp: string;
  pricingApproved: boolean;
  maxGuests: number;
  consumptionMl: number;
  priorityFlavors: string[];
  minLeadHours: number;
  campaignEnd: string | null;
  stores: Store[];
  blockedDates: string[];
  holidays: string[];
  hours: Record<string, { start: string; end: string }[]>;
  specialHours: Record<string, { start: string; end: string }[]>;
  capacity: Record<string, number>;
  deliveryRegions: { district: string; feeCents: number | null }[];
  discounts: Discount[];
  requireDocument: boolean;
  brand: {
    primary: string;
    accent: string;
    logo: string | null;
    hero: string | null;
    corporate: string | null;
    natal: string | null;
    reveillon: string | null;
    campaignLogo: string | null;
    headingFont: 'fraunces' | 'sans';
    headline: string;
    subtitle: string;
    finalHeadline: string;
  };
  analytics: { ga4: string; metaPixel: string; capi: boolean; confirmedConversion: boolean };
};
export type PublicSettings = Pick<
  Settings,
  | 'maxGuests'
  | 'consumptionMl'
  | 'minLeadHours'
  | 'campaignEnd'
  | 'blockedDates'
  | 'holidays'
  | 'hours'
  | 'specialHours'
  | 'requireDocument'
  | 'brand'
> & { stores: Store[]; deliveryDistricts: string[]; tracking: { ga4: string; metaPixel: string } };
export const occasions = [
  'Confraternização empresarial',
  'Natal em família',
  'Réveillon',
  'Encontro entre amigos',
  'Festas e eventos',
  'Outras celebrações',
] as const;
export const statuses = [
  'Solicitação recebida',
  'Aguardando atendimento',
  'Em atendimento',
  'Orçamento enviado',
  'Aguardando pagamento',
  'Confirmado',
  'Em preparação',
  'Pronto para retirada',
  'Saiu para entrega',
  'Concluído',
  'Cancelado',
] as const;
export type Status = (typeof statuses)[number];
export const confirmedStatuses: string[] = [
  'Confirmado',
  'Em preparação',
  'Pronto para retirada',
  'Saiu para entrega',
  'Concluído',
];
export type Attribution = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  referrer?: string;
  device?: string;
  entryPage?: string;
};
export type OrderInput = {
  idempotencyKey: string;
  occasion: string;
  guests: number | null;
  packageId: string | null;
  items: Line[];
  schedule: {
    mode: 'pickup' | 'delivery';
    date: string;
    time: string;
    storeId: string;
    cep: string;
    street: string;
    number: string;
    district: string;
    complement: string;
    reference: string;
    notes: string;
  };
  customer: { type: 'pf' | 'pj'; name: string; company: string; phone: string; document: string };
  paymentMethod: PaymentMethod;
  privacy: boolean;
  website?: string;
  consent: boolean;
  visitorId?: string;
  sessionId?: string;
  attribution: Attribution;
};
export type Quote = {
  subtotalCents: number;
  discountCents: number;
  discountId: string | null;
  afterDiscountCents: number;
  deliveryCents: number | null;
  totalCents: number;
  partial: boolean;
  pricingPending: boolean;
  fixedPackage: boolean;
  adjustedCents: number | null;
  approvedBy: string | null;
  items: {
    skuId: string;
    name: string;
    volumeMl: number;
    sugar: Sugar;
    quantity: number;
    unitCents: number;
  }[];
};
export type Order = Omit<OrderInput, 'paymentMethod'> & {
  paymentMethod?: PaymentMethod;
  id: string;
  code: string;
  createdAt: string;
  updatedAt: string;
  status: Status;
  volumeMl: number;
  quote: Quote;
  internalNotes: string;
  history: { at: string; actor: string; action: string }[];
  whatsappClicks: number;
};
export const eventNames = [
  'page_view',
  'order_started',
  'occasion_selected',
  'guest_count_defined',
  'recommendation_generated',
  'recommendation_accepted',
  'package_selected',
  'package_customized',
  'product_added',
  'product_removed',
  'order_builder_completed',
  'scheduling_completed',
  'checkout_started',
  'order_submitted',
  'whatsapp_clicked',
  'quote_sent',
  'order_confirmed',
  'order_cancelled',
] as const;
export type EventName = (typeof eventNames)[number];
export type Event = {
  id: string;
  name: EventName;
  at: string;
  visitorId: string;
  sessionId: string;
  orderId: string | null;
  attribution: Attribution;
  data: Record<string, string | number | boolean>;
};
export function formatVolume(ml: number) {
  return `${(ml / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} L`;
}
export function sizeLabel(ml: number) {
  return ml < 1000 ? `${ml} ml` : formatVolume(ml);
}
export function sugarLabel(s: Sugar) {
  return s === 'without' ? 'Sem açúcar' : s === 'with' ? 'Com açúcar' : 'A confirmar';
}
