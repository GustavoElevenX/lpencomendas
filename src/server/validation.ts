import { z } from 'zod';
import { occasions, eventNames } from '../lib/types';
const text = z
  .string()
  .trim()
  .max(200)
  .transform((s) => s.replace(/[<>\u0000-\u001f]/g, ''));
const image = z
  .string()
  .max(300)
  .regex(/^\/assets\/[a-zA-Z0-9_./-]+\.(webp|png|jpe?g|avif|svg)$/)
  .refine((s) => !s.includes('..'))
  .nullable();
export const lineSchema = z
  .object({ skuId: z.string().min(1).max(80), quantity: z.number().int().min(1).max(10000) })
  .strict();
export const attributionSchema = z
  .object({
    utm_source: text.optional(),
    utm_medium: text.optional(),
    utm_campaign: text.optional(),
    utm_content: text.optional(),
    utm_term: text.optional(),
    referrer: text.optional(),
    device: text.optional(),
    entryPage: text.optional(),
  })
  .strict();
export function validDocument(value: string, type: 'pf' | 'pj') {
  const s = value.toUpperCase().replace(/[.\s/-]/g, '');
  if (/^(\d)\1+$/.test(s)) return false;
  if (type === 'pf') {
    if (!/^\d{11}$/.test(s)) return false;
    for (let n = 9; n <= 10; n++) {
      let sum = 0;
      for (let i = 0; i < n; i++) sum += Number(s[i]) * (n + 1 - i);
      const digit = ((sum * 10) % 11) % 10;
      if (digit !== Number(s[n])) return false;
    }
    return true;
  }
  if (!/^[A-Z0-9]{12}\d{2}$/.test(s)) return false;
  for (let n = 12; n <= 13; n++) {
    let sum = 0;
    let w = n - 7;
    for (let i = 0; i < n; i++) {
      sum += (s.charCodeAt(i) - 48) * w;
      w = w === 2 ? 9 : w - 1;
    }
    const r = sum % 11;
    const digit = r < 2 ? 0 : 11 - r;
    if (digit !== Number(s[n])) return false;
  }
  return true;
}
export const orderSchema = z
  .object({
    idempotencyKey: z.string().uuid(),
    occasion: z.enum(occasions),
    guests: z.number().int().min(1).max(10000).nullable(),
    packageId: z.string().max(80).nullable(),
    items: z.array(lineSchema).min(1).max(200),
    schedule: z
      .object({
        mode: z.enum(['pickup', 'delivery']),
        date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        time: z.string().regex(/^\d{2}:\d{2}$/),
        storeId: text,
        cep: text,
        street: text,
        number: text,
        district: text,
        complement: text,
        reference: text,
        notes: z
          .string()
          .trim()
          .max(1000)
          .transform((s) => s.replace(/[<>\u0000-\u001f]/g, '')),
      })
      .strict(),
    customer: z
      .object({
        type: z.enum(['pf', 'pj']),
        name: text.pipe(z.string().min(2)),
        company: text,
        phone: z
          .string()
          .transform((s) => s.replace(/\D/g, ''))
          .refine((s) => /^(55)?[1-9]\d{9,10}$/.test(s), 'WhatsApp inválido.'),
        document: text,
      })
      .strict(),
    privacy: z.literal(true),
    website: z.string().max(0).optional(),
    consent: z.boolean(),
    visitorId: z.string().uuid().optional(),
    sessionId: z.string().uuid().optional(),
    attribution: attributionSchema,
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.customer.type === 'pj' && v.customer.company.length < 2)
      ctx.addIssue({
        code: 'custom',
        message: 'Informe a empresa.',
        path: ['customer', 'company'],
      });
    if (v.customer.document && !validDocument(v.customer.document, v.customer.type))
      ctx.addIssue({
        code: 'custom',
        message: 'Documento inválido.',
        path: ['customer', 'document'],
      });
    if (
      v.schedule.mode === 'delivery' &&
      (!v.schedule.street || !v.schedule.number || !v.schedule.district)
    )
      ctx.addIssue({ code: 'custom', message: 'Informe o endereço completo.', path: ['schedule'] });
  });
export const catalogSchema = z
  .object({
    products: z
      .array(
        z
          .object({
            id: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(80),
            name: text.pipe(z.string().min(1)),
            image,
            active: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(200),
    skus: z
      .array(
        z
          .object({
            id: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(80),
            productId: z.string().max(80),
            volumeMl: z.number().int().min(100).max(20000).multipleOf(100),
            priceCents: z.number().int().min(0).max(10000000),
            image: image.optional(),
            sugar: z.enum(['unspecified', 'with', 'without']),
            active: z.boolean(),
            available: z.boolean(),
          })
          .strict(),
      )
      .min(1)
      .max(2000),
    packages: z
      .array(
        z
          .object({
            id: z.string().max(80),
            name: text,
            guests: z.number().int().min(1).max(10000),
            priceCents: z.number().int().min(0).max(100000000),
            active: z.boolean(),
            image,
            items: z.array(lineSchema).min(1).max(200),
          })
          .strict(),
      )
      .max(100),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (
      v.skus.some((s) => !v.products.some((p) => p.id === s.productId)) ||
      v.packages.some((p) => p.items.some((i) => !v.skus.some((s) => s.id === i.skuId)))
    )
      ctx.addIssue({ code: 'custom', message: 'Referência de produto ou SKU inválida.' });
  });
const interval = z
  .object({
    start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    end: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  })
  .refine((x) => x.end > x.start);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const settingsSchema = z
  .object({
    whatsapp: z.string().regex(/^(55\d{10,11})?$/),
    pricingApproved: z.boolean(),
    maxGuests: z.number().int().min(1).max(10000),
    consumptionMl: z.number().int().min(100).max(2000).multipleOf(100),
    priorityFlavors: z.array(z.string().max(80)).min(1).max(200),
    minLeadHours: z.number().int().min(48).max(720),
    campaignEnd: z.iso.datetime({ offset: true }).nullable(),
    stores: z
      .array(
        z
          .object({
            id: z.string().max(80),
            name: text,
            address: text,
            phone: text,
            active: z.boolean(),
            approved: z.boolean(),
            image: image.optional(),
          })
          .strict(),
      )
      .max(100),
    blockedDates: z.array(date).max(1000),
    holidays: z.array(date).max(1000),
    hours: z.record(z.string().regex(/^[0-6]$/), z.array(interval).max(10)),
    specialHours: z.record(date, z.array(interval).max(10)),
    capacity: z.record(date, z.number().int().min(0).max(100000000)),
    deliveryRegions: z
      .array(
        z
          .object({ district: text, feeCents: z.number().int().min(0).max(1000000).nullable() })
          .strict(),
      )
      .max(500),
    discounts: z
      .array(
        z
          .object({
            id: z.string().max(80),
            name: text,
            approved: z.boolean(),
            active: z.boolean(),
            basisPoints: z.number().int().min(0).max(10000),
            minItems: z.number().int().min(1).max(10000),
            minFiveLiters: z.number().int().min(0).max(10000),
            scope: z.enum(['all', 'five-liter']),
            priority: z.number().int().min(0).max(100),
          })
          .strict(),
      )
      .max(20),
    requireDocument: z.boolean(),
    brand: z
      .object({
        primary: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        accent: z.string().regex(/^#[0-9a-fA-F]{6}$/),
        logo: image,
        hero: image,
        corporate: image,
        natal: image,
        reveillon: image,
        campaignLogo: image,
        headingFont: z.enum(['fraunces', 'sans']),
        headline: text,
        subtitle: z.string().trim().max(1000),
        finalHeadline: text,
      })
      .strict(),
    analytics: z
      .object({
        ga4: z.string().regex(/^(G-[A-Z0-9]+)?$/),
        metaPixel: z.string().regex(/^\d{0,30}$/),
        capi: z.boolean(),
        confirmedConversion: z.boolean(),
      })
      .strict(),
  })
  .strict();
export const publicEventSchema = z
  .object({
    id: z.string().uuid(),
    name: z
      .enum(eventNames)
      .refine(
        (n) =>
          ![
            'order_submitted',
            'whatsapp_clicked',
            'quote_sent',
            'order_confirmed',
            'order_cancelled',
          ].includes(n),
      ),
    visitorId: z.string().uuid(),
    sessionId: z.string().uuid(),
    attribution: attributionSchema,
    data: z
      .object({
        skuId: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(80)
          .optional(),
        quantity: z.number().int().min(1).max(10000).optional(),
        occasion: z.enum(occasions).optional(),
        guests: z.number().int().min(1).max(10000).optional(),
        packageId: z
          .string()
          .regex(/^[a-z0-9-]+$/)
          .max(80)
          .optional(),
        step: z.number().int().min(1).max(7).optional(),
      })
      .strict(),
  })
  .strict();
