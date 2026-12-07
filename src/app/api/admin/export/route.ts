import { csv, production } from '@/lib/analytics';
import { paymentLabels } from '@/lib/payment';
import { readOrders } from '@/server/repository';
import { requireAdmin, errorResponse } from '@/server/security';
export async function GET(request: Request) {
  try {
    await requireAdmin();
    const params = new URL(request.url).searchParams;
    const orders = await readOrders();
    let rows: unknown[][];
    let name = 'encomendas';
    if (params.get('type') === 'production') {
      const date = params.get('date') || '';
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Data inválida.');
      const report = production(orders, date);
      rows = [
        ['Sabor', 'Tamanho ml', 'Açúcar', 'Embalagens', 'Litros', 'Unidade/modalidade', 'Horário'],
        ...report.rows.map((r) => [
          r.flavor,
          r.volumeMl,
          r.sugar,
          r.quantity,
          r.liters,
          r.store,
          r.time,
        ]),
      ];
      name = `producao-${date}`;
    } else {
      const filtered = orders.filter(
        (o) =>
          (!params.get('from') || o.createdAt.slice(0, 10) >= params.get('from')!) &&
          (!params.get('to') || o.createdAt.slice(0, 10) <= params.get('to')!) &&
          (!params.get('status') || o.status === params.get('status')) &&
          (!params.get('store') || o.schedule.storeId === params.get('store')) &&
          (!params.get('customerType') || o.customer.type === params.get('customerType')) &&
          (!params.get('occasion') || o.occasion === params.get('occasion')) &&
          (!params.get('source') || o.attribution.utm_source === params.get('source')),
      );
      rows = [
        [
          'Código',
          'Cliente',
          'WhatsApp',
          'Tipo',
          'Empresa',
          'Ocasião',
          'Convidados',
          'Evento',
          'Horário',
          'Modalidade',
          'Unidade',
          'Litros',
          'Origem',
          'Subtotal centavos',
          'Desconto centavos',
          'Frete centavos',
          'Total centavos',
          'Ajustado centavos',
          'Status',
          'Forma de pagamento',
        ],
        ...filtered.map((o) => [
          o.code,
          o.customer.name,
          o.customer.phone,
          o.customer.type,
          o.customer.company,
          o.occasion,
          o.guests,
          o.schedule.date,
          o.schedule.time,
          o.schedule.mode,
          o.schedule.storeId,
          o.volumeMl / 1000,
          o.attribution.utm_source,
          o.quote.subtotalCents,
          o.quote.discountCents,
          o.quote.deliveryCents,
          o.quote.totalCents,
          o.quote.adjustedCents,
          o.status,
          o.paymentMethod ? paymentLabels[o.paymentMethod] : 'Não informada',
        ]),
      ];
    }
    return new Response(csv(rows), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${name}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (e) {
    return errorResponse(e);
  }
}
