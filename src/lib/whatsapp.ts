import type { Order, Settings } from './types';
import { formatVolume, sizeLabel, sugarLabel } from './types';
import { paymentLabels, depositNotice } from './payment';
export const DEFAULT_WHATSAPP = '5598985230503';
export function whatsappMessage(order: Order, stores: Settings['stores']) {
  const c = order.customer;
  const s = order.schedule;
  const store = stores.find((p) => p.id === s.storeId);
  return [
    'Olá! Montei uma encomenda pelo site do Dezembro Mix e gostaria de confirmar os valores e a disponibilidade.',
    '',
    '*DEZEMBRO MIX — NOVA ENCOMENDA*',
    `Código: ${order.code}`,
    `Cliente: ${c.name}`,
    `WhatsApp de contato: ${c.phone}`,
    `Tipo: ${c.type === 'pj' ? 'Pessoa jurídica' : 'Pessoa física'}`,
    ...(c.type === 'pj' ? [`Empresa: ${c.company}`] : []),
    `Ocasião: ${order.occasion}`,
    ...(order.guests ? [`Convidados: ${order.guests} pessoas`] : []),
    '',
    '*MINHA ENCOMENDA*',
    `Tipo de encomenda: ${order.quote.fixedPackage ? 'Pacote oficial' : order.packageId ? 'Pacote personalizado' : 'Combinação personalizada'}`,
    ...order.quote.items.map(
      (i) => `${i.quantity}x ${i.name} — ${sizeLabel(i.volumeMl)} — ${sugarLabel(i.sugar)}`,
    ),
    `Total de embalagens: ${order.quote.items.reduce((total, i) => total + i.quantity, 0)}`,
    `Volume total: ${formatVolume(order.volumeMl)}`,
    `Rendimento estimado: ${Math.floor(order.volumeMl / 200)} copos de 200 ml.`,
    '',
    '*AGENDAMENTO*',
    `Data: ${s.date.split('-').reverse().join('/')}`,
    `Horário: ${s.time}`,
    `Modalidade: ${s.mode === 'pickup' ? 'Retirada' : 'Entrega'}`,
    ...(s.mode === 'pickup'
      ? [
          `Unidade: ${store?.name ?? s.storeId}`,
          `Endereço da unidade: ${store?.address || 'A confirmar'}`,
        ]
      : [
          `Endereço: ${s.street}, ${s.number} — ${s.district}`,
          `CEP: ${s.cep || 'Não informado'}`,
          `Complemento: ${s.complement || 'Nenhum'}`,
          `Referência: ${s.reference || 'Nenhuma'}`,
        ]),
    `Observações: ${s.notes || 'Nenhuma.'}`,
    ...(order.paymentMethod
      ? [
          '',
          '*PAGAMENTO*',
          `Forma de pagamento: ${paymentLabels[order.paymentMethod]}`,
          depositNotice,
          'Valores e instruções de pagamento serão confirmados pela equipe no WhatsApp.',
        ]
      : []),
    '',
    'Gostaria de finalizar minha encomenda com vocês!',
  ].join('\n');
}
export function whatsappLink(phone: string, message: string) {
  return /^55\d{10,11}$/.test(phone)
    ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    : null;
}
