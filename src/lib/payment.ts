export const paymentMethods = ['pix', 'card'] as const;
export type PaymentMethod = (typeof paymentMethods)[number];
export const paymentLabels: Record<PaymentMethod, string> = { pix: 'Pix', card: 'Cartão' };
export const depositNotice = 'Para confirmar sua encomenda, é necessário pagar 50% do valor total.';
