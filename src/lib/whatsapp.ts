import type { Order, Settings } from './types';
import { formatVolume, sizeLabel, sugarLabel } from './types';
export function whatsappMessage(order: Order, stores: Settings['stores']) {
  const c = order.customer;
  const s = order.schedule;
  return [
    'Olá! Montei uma encomenda pelo site do Dezembro Mix e gostaria de confirmar os valores e a disponibilidade.',
    '',
    '*DEZEMBRO MIX — NOVA ENCOMENDA*',
    `Código: ${order.code}`,
    `Cliente: ${c.name}`,
    `Tipo: ${c.type === 'pj' ? 'Pessoa jurídica' : 'Pessoa física'}`,
    ...(c.type === 'pj' ? [`Empresa: ${c.company}`] : []),
    `Ocasião: ${order.occasion}`,
    ...(order.guests ? [`Convidados: ${order.guests} pessoas`] : []),
    '',
    '*MINHA ENCOMENDA*',
    ...order.quote.items.map(
      (i) =>
        `${i.quantity}x ${i.name} — ${sizeLabel(i.volumeMl)}${i.sugar === 'unspecified' ? '' : ` — ${sugarLabel(i.sugar)}`}`,
    ),
    `Volume total: ${formatVolume(order.volumeMl)}`,
    `Rendimento estimado: ${Math.floor(order.volumeMl / 200)} copos de 200 ml.`,
    '',
    '*AGENDAMENTO*',
    `Data: ${s.date.split('-').reverse().join('/')}`,
    `Horário: ${s.time}`,
    `Modalidade: ${s.mode === 'pickup' ? 'Retirada' : 'Entrega'}`,
    ...(s.mode === 'pickup'
      ? [`Unidade: ${stores.find((p) => p.id === s.storeId)?.name ?? s.storeId}`]
      : [
          `Endereço: ${s.street}, ${s.number} — ${s.district}`,
          `CEP: ${s.cep || 'Não informado'}`,
          `Complemento: ${s.complement || 'Nenhum'}`,
          `Referência: ${s.reference || 'Nenhuma'}`,
        ]),
    `Observações: ${s.notes || 'Nenhuma.'}`,
    '',
    'Gostaria de finalizar minha encomenda com vocês!',
  ].join('\n');
}
export function whatsappLink(phone: string, message: string) {
  return /^55\d{10,11}$/.test(phone)
    ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
    : null;
}
