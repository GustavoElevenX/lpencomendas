'use client';
import { useCallback, useEffect, useState, useRef } from 'react';
import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  LayoutDashboard,
  Settings2,
  Package,
  LogOut,
  Download,
  X,
  ImagePlus,
  CheckCircle2,
} from 'lucide-react';
import type { Catalog, Event, Order, Settings, Status } from '@/lib/types';
import { statuses, occasions, formatVolume, sizeLabel, sugarLabel } from '@/lib/types';
import { paymentLabels } from '@/lib/payment';
import { metrics, commercialIntelligence, production } from '@/lib/analytics';
import { whatsappMessage, whatsappLink } from '@/lib/whatsapp';
import { api } from '@/lib/client-api';
import { Media } from './media';
import { Brand } from './brand';
import { ConversionDispatcher } from './conversion-dispatcher';
type Data = { catalog: Catalog; settings: Settings; orders: Order[]; events: Event[] };
const money = (n: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(n / 100);
const tabs = [
  { id: 'dashboard', name: 'Visão geral', icon: LayoutDashboard },
  { id: 'orders', name: 'Encomendas', icon: ClipboardList },
  { id: 'intelligence', name: 'Inteligência comercial', icon: BarChart3 },
  { id: 'production', name: 'Planejamento de produção', icon: CalendarDays },
  { id: 'catalog', name: 'Catálogo e pacotes', icon: Package },
  { id: 'settings', name: 'Configurações', icon: Settings2 },
];
function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="admin-empty">
      <ClipboardList size={30} />
      <p>{children}</p>
    </div>
  );
}
function JsonEditor({
  value,
  onSave,
  label,
  help,
}: {
  value: unknown;
  onSave: (v: any) => Promise<void>;
  label: string;
  help: string;
}) {
  const [text, setText] = useState(JSON.stringify(value, null, 2));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setText(JSON.stringify(value, null, 2)), [value]);
  return (
    <div className="json-editor">
      <p>{help}</p>
      <label className="field">
        {label}
        <textarea
          rows={16}
          spellCheck={false}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button
        className="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError('');
          try {
            await onSave(JSON.parse(text));
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? 'Salvando…' : `Salvar ${label.toLocaleLowerCase('pt-BR')}`}
      </button>
    </div>
  );
}
export function AdminApp() {
  const [data, setData] = useState<Data | null>(null);
  const [tab, setTab] = useState('dashboard');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [search, setSearch] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('');
  const [store, setStore] = useState('');
  const [type, setType] = useState('');
  const [occasion, setOccasion] = useState('');
  const [source, setSource] = useState('');
  const load = useCallback(async () => {
    try {
      setData(await api<Data>('/api/admin'));
      setError('');
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);
  useEffect(() => {
    void load();
  }, [load]);
  async function save(payload: unknown) {
    await api('/api/admin', payload);
    await load();
    setNotice('Alterações salvas e registradas na auditoria.');
  }
  if (!data)
    return (
      <main id="conteudo" className="container section">
        <h1>Central da equipe</h1>
        {error ? (
          <>
            <p className="error">{error}</p>
            <a href="/admin/login">Entrar novamente</a>
            <button onClick={load}>Tentar novamente</button>
          </>
        ) : (
          <p>Carregando dados…</p>
        )}
      </main>
    );
  const orders = data.orders.filter(
    (o) =>
      (!from || o.createdAt.slice(0, 10) >= from) &&
      (!to || o.createdAt.slice(0, 10) <= to) &&
      (!status || o.status === status) &&
      (!store || o.schedule.storeId === store) &&
      (!type || o.customer.type === type) &&
      (!occasion || o.occasion === occasion) &&
      (!source || o.attribution.utm_source === source),
  );
  const events = data.events.filter(
    (e) => (!from || e.at.slice(0, 10) >= from) && (!to || e.at.slice(0, 10) <= to),
  );
  const stats = metrics(orders, events);
  const intel = commercialIntelligence(orders);
  const exportParams = new URLSearchParams({
    from,
    to,
    status,
    store,
    customerType: type,
    occasion,
    source,
  });
  const shown = orders.filter((o) =>
    [o.code, o.customer.name, o.customer.company, o.customer.phone]
      .join(' ')
      .toLocaleLowerCase('pt-BR')
      .includes(search.toLocaleLowerCase('pt-BR')),
  );
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <Brand logo={data.settings.brand.logo} />
          <span>Central de encomendas</span>
        </div>
        <nav aria-label="Navegação administrativa">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={t.id === tab ? 'active' : ''}
              onClick={() => {
                setTab(t.id);
                setSelected(null);
                setNotice('');
              }}
            >
              <t.icon size={19} />
              {t.name}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span>Dezembro Mix 2026</span>
          <button
            onClick={async () => {
              await api('/api/admin/login', undefined, 'DELETE');
              location.assign('/admin/login');
            }}
          >
            <LogOut size={17} />
            Sair da central
          </button>
        </div>
      </aside>
      <main id="conteudo" className="admin-main">
        <header className="admin-top">
          <div>
            <p>CASA DE SUCOS MIX</p>
            <h1>{tabs.find((t) => t.id === tab)?.name}</h1>
          </div>
          <button className="button outline small" onClick={load}>
            Atualizar dados
          </button>
        </header>
        {!data.settings.pricingApproved ? (
          <div className="admin-alert">
            <strong>Tabela 2025 aguardando aprovação para 2026.</strong>
            <span>Os orçamentos estão marcados como pendentes de validação comercial.</span>
          </div>
        ) : null}
        {notice ? (
          <p className="success" role="status">
            <CheckCircle2 size={17} />
            {notice}
          </p>
        ) : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        {!['catalog', 'settings', 'production'].includes(tab) ? (
          <div className="admin-filters">
            <label className="field">
              De
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="field">
              Até
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
            <label className="field">
              Status
              <select value={status} onChange={(e) => setStatus(e.target.value)}>
                <option value="">Todos</option>
                {statuses.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Unidade
              <select value={store} onChange={(e) => setStore(e.target.value)}>
                <option value="">Todas</option>
                {data.settings.stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field">
              Cliente
              <select value={type} onChange={(e) => setType(e.target.value)}>
                <option value="">Todos</option>
                <option value="pf">Pessoa física</option>
                <option value="pj">Pessoa jurídica</option>
              </select>
            </label>
            <label className="field">
              Ocasião
              <select value={occasion} onChange={(e) => setOccasion(e.target.value)}>
                <option value="">Todas</option>
                {occasions.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
            <label className="field">
              Origem
              <select value={source} onChange={(e) => setSource(e.target.value)}>
                <option value="">Todas</option>
                {[...new Set(data.orders.map((o) => o.attribution.utm_source).filter(Boolean))].map(
                  (s) => (
                    <option key={s}>{s}</option>
                  ),
                )}
              </select>
            </label>
          </div>
        ) : null}
        {tab === 'dashboard' ? (
          <>
            <div className="metric-grid">
              {[
                ['Solicitações salvas', stats.saved],
                ['Volume solicitado', formatVolume(stats.requestedMl)],
                ['Valor potencial', money(stats.potentialCents)],
                ['Vendas confirmadas', stats.confirmed],
                ['Volume confirmado', formatVolume(stats.confirmedMl)],
                ['Faturamento confirmado', money(stats.revenueCents)],
                ['Ticket médio confirmado', money(stats.averageCents)],
                ['Cliques no WhatsApp', stats.whatsapp],
              ].map(([label, value]) => (
                <article className="metric" key={label}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </article>
              ))}
            </div>
            <div className="admin-panel">
              <h2>Funil comercial</h2>
              <p>
                Coorte de visitantes com consentimento. Funil sequencial de pessoas únicas: cada
                etapa exige as anteriores; a taxa usa a etapa anterior como denominador. Dados de
                navegação obedecem ao período; filtros comerciais restringem as etapas de
                solicitação.
              </p>
              <div className="funnel">
                {stats.stages.map((s) => (
                  <div key={s.name}>
                    <span>{s.name}</span>
                    <div className="funnel-track">
                      <i
                        style={{
                          width: `${stats.visitors ? Math.min(100, (s.count / stats.visitors) * 100) : 0}%`,
                        }}
                      />
                    </div>
                    <strong>{s.count}</strong>
                    <small>{s.rate === null ? '—' : `${(s.rate * 100).toFixed(1)}%`}</small>
                  </div>
                ))}
              </div>
            </div>
            <details className="admin-panel">
              <summary>Mais indicadores de navegação e conversão</summary>
              <div className="metric-grid">
                {[
                  ['Visitantes únicos estimados', stats.visitors],
                  ['Sessões', stats.sessions],
                  ['Visualizações', stats.views],
                  ['Encomendas iniciadas', stats.started],
                  ['Recomendações geradas', stats.recommendations],
                  ['Pacotes selecionados', stats.packages],
                  ['Encomendas montadas', stats.built],
                  ['Canceladas', stats.cancelled],
                ].map(([l, v]) => (
                  <article className="metric" key={l}>
                    <span>{l}</span>
                    <strong>{v}</strong>
                  </article>
                ))}
              </div>
              <p>
                Eventos são medidos apenas após consentimento. Solicitações salvas e faturamento são
                registros operacionais, inclusive sem consentimento analítico. Valores potenciais
                excluem cancelamentos e podem ter frete pendente.
              </p>
            </details>
          </>
        ) : null}
        {tab === 'orders' ? (
          <>
            <div className="table-toolbar">
              <label className="field">
                Buscar código, cliente, empresa ou telefone
                <input
                  type="search"
                  placeholder="DMX-000001 ou nome do cliente"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              <a className="button outline small" href={`/api/admin/export?${exportParams}`}>
                <Download size={16} />
                Exportar CSV
              </a>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código / solicitação</th>
                    <th>Cliente</th>
                    <th>Evento</th>
                    <th>Recebimento</th>
                    <th>Volume</th>
                    <th>Orçamento</th>
                    <th>Status</th>
                    <th>Detalhes</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((o) => (
                    <tr key={o.id}>
                      <td>
                        <strong>{o.code}</strong>
                        <small>
                          {new Date(o.createdAt).toLocaleDateString('pt-BR', {
                            timeZone: 'America/Fortaleza',
                          })}
                        </small>
                      </td>
                      <td>
                        {o.customer.name}
                        <small>{o.customer.company || o.customer.type.toUpperCase()}</small>
                      </td>
                      <td>
                        {o.schedule.date.split('-').reverse().join('/')}
                        <small>
                          {o.schedule.time} · {o.occasion}
                        </small>
                      </td>
                      <td>{o.schedule.mode === 'pickup' ? o.schedule.storeId : 'Entrega'}</td>
                      <td>{formatVolume(o.volumeMl)}</td>
                      <td>
                        {money(o.quote.adjustedCents ?? o.quote.totalCents)}
                        {o.quote.partial ? <small>Frete pendente</small> : null}
                        {o.quote.pricingPending ? <small>Tabela a validar</small> : null}
                      </td>
                      <td>
                        <span className="status-chip">{o.status}</span>
                      </td>
                      <td>
                        <button className="text-link" onClick={() => setSelected(o)}>
                          Abrir
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!shown.length ? (
                <Empty>Nenhuma encomenda encontrada. As solicitações salvas aparecerão aqui.</Empty>
              ) : null}
            </div>
          </>
        ) : null}
        {tab === 'intelligence' ? (
          <>
            <div className="admin-panel">
              <h2>Sabores e demanda</h2>
              <p>
                Média de convidados:{' '}
                {intel.averageGuests.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}.
                Solicitado inclui todas as solicitações filtradas; confirmado considera apenas
                vendas e etapas de produção.
              </p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Sabor</th>
                      <th>Embalagens solicitadas</th>
                      <th>Embalagens confirmadas</th>
                      <th>Litros solicitados</th>
                      <th>Litros confirmados</th>
                    </tr>
                  </thead>
                  <tbody>
                    {intel.flavors.map((f) => (
                      <tr key={f.name}>
                        <td>{f.name}</td>
                        <td>{f.units}</td>
                        <td>{f.confirmedUnits}</td>
                        <td>{formatVolume(f.requestedMl)}</td>
                        <td>{formatVolume(f.confirmedMl)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!intel.flavors.length ? <Empty>Ainda não há dados de sabores.</Empty> : null}
              </div>
            </div>
            <div className="intelligence-grid">
              {[
                ['Ocasiões', intel.occasions],
                ['Tamanhos (ml)', intel.sizes],
                ['Pacotes de origem', intel.packages],
                ['Unidades', intel.stores],
                ['Datas de recebimento', intel.dates],
                ['Tipo de cliente', intel.types],
                ['Entrega e retirada', intel.modes],
                ['Origem dos leads', intel.sources],
                ['Horários solicitados', intel.hours],
              ].map(([title, rows]) => (
                <div className="admin-panel" key={title as string}>
                  <h2>{title as string}</h2>
                  {(rows as [string, number][]).length ? (
                    <ul className="rank-list">
                      {(rows as [string, number][]).map(([name, value]) => (
                        <li key={name}>
                          <span>{name}</span>
                          <strong>{value}</strong>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="subtle">Sem dados para este filtro.</p>
                  )}
                </div>
              ))}
            </div>
            <div className="admin-panel">
              <h2>Conversão por campanha</h2>
              <p>Vendas confirmadas ÷ solicitações salvas da campanha.</p>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Campanha</th>
                      <th>Solicitações</th>
                      <th>Confirmadas</th>
                      <th>Conversão</th>
                    </tr>
                  </thead>
                  <tbody>
                    {intel.campaigns.map((c) => (
                      <tr key={c.name}>
                        <td>{c.name}</td>
                        <td>{c.total}</td>
                        <td>{c.confirmed}</td>
                        <td>{((c.confirmed / c.total) * 100).toFixed(1)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : null}
        {tab === 'production' ? <Production orders={data.orders} /> : null}
        {tab === 'catalog' ? (
          <CatalogEditor
            catalog={data.catalog}
            onSave={(catalog) => save({ action: 'catalog', catalog })}
          />
        ) : null}
        {tab === 'settings' ? (
          <SettingsEditor
            settings={data.settings}
            catalog={data.catalog}
            onSave={(settings) => save({ action: 'settings', settings })}
          />
        ) : null}
      </main>
      {selected ? (
        <OrderDetail
          key={selected.id}
          order={selected}
          settings={data.settings}
          onClose={() => setSelected(null)}
          onSave={async (patch) => {
            await save({ action: 'order', patch: { id: selected.id, ...patch } });
            setSelected(null);
          }}
        />
      ) : null}
    </div>
  );
}
function Production({ orders }: { orders: Order[] }) {
  const [date, setDate] = useState(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Fortaleza' }).format(new Date()),
  );
  const p = production(orders, date);
  return (
    <>
      <div className="table-toolbar">
        <label className="field">
          Data de entrega ou retirada
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <a className="button outline small" href={`/api/admin/export?type=production&date=${date}`}>
          <Download size={16} />
          Mapa de produção CSV
        </a>
      </div>
      <div className="metric-grid">
        <article className="metric">
          <span>Encomendas confirmadas</span>
          <strong>{p.confirmed.length}</strong>
        </article>
        <article className="metric">
          <span>Volume para produzir</span>
          <strong>{formatVolume(p.volumeMl)}</strong>
        </article>
        <article className="metric">
          <span>Pendentes de preparação</span>
          <strong>{p.awaitingPreparation}</strong>
        </article>
      </div>
      <div className="admin-panel">
        <h2>Demanda efetiva por embalagem, unidade e horário</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sabor</th>
                <th>Tamanho</th>
                <th>Açúcar</th>
                <th>Embalagens</th>
                <th>Litros</th>
                <th>Destino</th>
                <th>Horário</th>
              </tr>
            </thead>
            <tbody>
              {p.rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.flavor}</td>
                  <td>{sizeLabel(r.volumeMl)}</td>
                  <td>{r.sugar}</td>
                  <td>{r.quantity}</td>
                  <td>{r.liters}</td>
                  <td>{r.store}</td>
                  <td>{r.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!p.rows.length ? <Empty>Sem produção confirmada para esta data.</Empty> : null}
        </div>
      </div>
      <div className="admin-panel">
        <h2>Solicitações ainda não confirmadas · {p.pending.length}</h2>
        <p>Estas solicitações não compõem a demanda de produção acima.</p>
        {p.pending.map((o) => (
          <div className="rank-list" key={o.id}>
            <p>
              {o.code} · {o.customer.name} · {formatVolume(o.volumeMl)} · {o.status}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
function OrderDetail({
  order: o,
  settings,
  onClose,
  onSave,
}: {
  order: Order;
  settings: Settings;
  onClose: () => void;
  onSave: (patch: Record<string, unknown>) => Promise<void>;
}) {
  const [status, setStatus] = useState(o.status);
  const [adjust, setAdjust] = useState(
    o.quote.adjustedCents === null ? '' : (o.quote.adjustedCents / 100).toFixed(2),
  );
  const [notes, setNotes] = useState(o.internalNotes);
  const [approve, setApprove] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const q = o.quote;
  const contact = o.customer.phone.startsWith('55') ? o.customer.phone : `55${o.customer.phone}`;
  return (
    <dialog
      ref={dialog}
      className="order-dialog"
      aria-label={`Detalhes ${o.code}`}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <section
        className="order-detail"
        onKeyDown={(e) => {
          if (e.key === 'Escape') onClose();
        }}
      >
        <header>
          <div>
            <p>Solicitação de encomenda</p>
            <h2>{o.code}</h2>
          </div>
          <button className="icon-button" autoFocus onClick={onClose} aria-label="Fechar detalhes">
            <X size={24} />
          </button>
        </header>
        <dl className="review-details">
          <dt>Cliente</dt>
          <dd>
            {o.customer.name} · {o.customer.phone}
          </dd>
          <dt>Tipo / empresa</dt>
          <dd>
            {o.customer.type.toUpperCase()} · {o.customer.company || '—'}
          </dd>
          {o.customer.document ? (
            <>
              <dt>Documento</dt>
              <dd>{o.customer.document}</dd>
            </>
          ) : null}
          <dt>Ocasião / convidados</dt>
          <dd>
            {o.occasion} · {o.guests ?? 'Manual'}
          </dd>
          <dt>Solicitado / recomendado</dt>
          <dd>
            {formatVolume(o.volumeMl)} /{' '}
            {o.guests ? formatVolume(o.guests * settings.consumptionMl) : 'Manual'}
          </dd>
          <dt>Recebimento</dt>
          <dd>
            {o.schedule.date} · {o.schedule.time} ·{' '}
            {o.schedule.mode === 'pickup'
              ? o.schedule.storeId
              : `${o.schedule.street}, ${o.schedule.number}, ${o.schedule.district}; CEP ${o.schedule.cep}; ${o.schedule.complement}; referência ${o.schedule.reference}`}
          </dd>
          <dt>Observações do cliente</dt>
          <dd>{o.schedule.notes || 'Nenhuma'}</dd>
          <dt>Forma de pagamento escolhida</dt>
          <dd>{o.paymentMethod ? paymentLabels[o.paymentMethod] : 'Não informada'}</dd>
          <dt>Origem / campanha</dt>
          <dd>
            {o.attribution.utm_source || 'Direto / sem consentimento'} ·{' '}
            {o.attribution.utm_campaign || '—'}
          </dd>
          <dt>Pacote de origem</dt>
          <dd>
            {o.packageId || 'Personalizada'} ·{' '}
            {q.fixedPackage ? 'preço fixo' : 'composição personalizada'}
          </dd>
        </dl>
        <h3>Produtos e snapshot comercial</h3>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Produto</th>
                <th>Quantidade</th>
                <th>Unitário</th>
              </tr>
            </thead>
            <tbody>
              {q.items.map((i) => (
                <tr key={`${i.skuId}-${i.sugar}`}>
                  <td>
                    {i.name} · {sizeLabel(i.volumeMl)} · {sugarLabel(i.sugar)}
                  </td>
                  <td>{i.quantity}</td>
                  <td>{money(i.unitCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="quote-totals">
          <dt>Subtotal {q.fixedPackage ? 'do pacote' : ''}</dt>
          <dd>{money(q.subtotalCents)}</dd>
          <dt>Desconto</dt>
          <dd>{money(q.discountCents)}</dd>
          <dt>Após desconto</dt>
          <dd>{money(q.afterDiscountCents)}</dd>
          <dt>Frete</dt>
          <dd>{q.deliveryCents === null ? 'Pendente' : money(q.deliveryCents)}</dd>
          <dt>Orçamento {q.partial ? 'parcial' : ''}</dt>
          <dd>{money(q.totalCents)}</dd>
          <dt>Valor ajustado</dt>
          <dd>{q.adjustedCents === null ? '—' : money(q.adjustedCents)}</dd>
          <dt>Aprovado por</dt>
          <dd>{q.approvedBy || 'Pendente'}</dd>
        </dl>
        <div className="detail-actions">
          <button
            className="button outline small"
            onClick={async () => {
              await navigator.clipboard.writeText(
                `${whatsappMessage(o, settings.stores)}\n\nORÇAMENTO INTERNO\nSubtotal: ${money(q.subtotalCents)}\nDesconto: ${money(q.discountCents)}\nFrete: ${q.deliveryCents === null ? 'Pendente' : money(q.deliveryCents)}\nTotal: ${money(q.adjustedCents ?? q.totalCents)}`,
              );
              setCopied(true);
            }}
          >
            {copied ? 'Orçamento copiado' : 'Copiar orçamento'}
          </button>
          <a
            className="button small"
            href={
              whatsappLink(
                contact,
                `Olá, ${o.customer.name}! Vamos falar sobre sua solicitação ${o.code}?`,
              ) || '#'
            }
            target="_blank"
            rel="noreferrer"
          >
            Contatar no WhatsApp
          </a>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              await onSave({
                status,
                adjustedCents: adjust === '' ? null : Math.round(Number(adjust) * 100),
                internalNotes: notes,
                approveQuote: approve,
              });
            } catch (e) {
              setError((e as Error).message);
              setBusy(false);
            }
          }}
        >
          <label className="field">
            Status comercial
            <select value={status} onChange={(e) => setStatus(e.target.value as Status)}>
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label className="field">
            Valor final ajustado pela equipe (R$)
            <input
              type="number"
              step="0.01"
              min={0}
              value={adjust}
              onChange={(e) => setAdjust(e.target.value)}
              placeholder="Deixe vazio para usar o orçamento"
            />
          </label>
          <label className="field">
            Observações internas
            <textarea
              rows={3}
              maxLength={4000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <label className="check-label">
            <input
              type="checkbox"
              checked={approve}
              onChange={(e) => setApprove(e.target.checked)}
            />
            Validar este snapshot de orçamento para a campanha atual.
          </label>
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <button className="button" disabled={busy}>
            {busy ? 'Salvando…' : 'Salvar atendimento'}
          </button>
        </form>
        <details>
          <summary>Histórico da solicitação</summary>
          {o.history.map((h, i) => (
            <p key={i}>
              {new Date(h.at).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })} ·{' '}
              {h.action} · {h.actor}
            </p>
          ))}
        </details>
      </section>
    </dialog>
  );
}
function CatalogEditor({
  catalog,
  onSave,
}: {
  catalog: Catalog;
  onSave: (c: Catalog) => Promise<void>;
}) {
  const [draft, setDraft] = useState(catalog);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState('');
  useEffect(() => setDraft(catalog), [catalog]);
  async function save() {
    setBusy(true);
    setError('');
    try {
      await onSave(draft);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="admin-panel">
        <h2>Produtos e disponibilidade</h2>
        <p>
          Alterações comerciais suspendem a aprovação da tabela. Orçamentos existentes mantêm seus
          snapshots.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sabor</th>
                <th>Fotografia (caminho em /assets/)</th>
                <th>Ativo</th>
              </tr>
            </thead>
            <tbody>
              {draft.products.map((p) => (
                <tr key={p.id}>
                  <td>
                    <input
                      aria-label={`Nome ${p.name}`}
                      value={p.name}
                      onChange={(e) =>
                        setDraft((c) => ({
                          ...c,
                          products: c.products.map((x) =>
                            x.id === p.id ? { ...x, name: e.target.value } : x,
                          ),
                        }))
                      }
                    />
                  </td>
                  <td>
                    <input
                      aria-label={`Fotografia ${p.name}`}
                      value={p.image || ''}
                      placeholder="/assets/products/arquivo.webp"
                      onChange={(e) =>
                        setDraft((c) => ({
                          ...c,
                          products: c.products.map((x) =>
                            x.id === p.id ? { ...x, image: e.target.value || null } : x,
                          ),
                        }))
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="checkbox"
                      aria-label={`Ativar ${p.name}`}
                      checked={p.active}
                      onChange={(e) =>
                        setDraft((c) => ({
                          ...c,
                          products: c.products.map((x) =>
                            x.id === p.id ? { ...x, active: e.target.checked } : x,
                          ),
                        }))
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="inline-form">
          <label className="field">
            Novo sabor
            <input value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <button
            className="button outline small"
            onClick={() => {
              if (!name.trim()) return;
              const id = name
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '')
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-|-$/g, '');
              if (draft.products.some((p) => p.id === id)) {
                setError('Esse sabor já existe.');
                return;
              }
              setDraft((c) => ({
                ...c,
                products: [...c.products, { id, name: name.trim(), image: null, active: false }],
              }));
              setName('');
            }}
          >
            Adicionar produto
          </button>
        </div>
      </div>
      <div className="admin-panel">
        <h2>SKUs · {draft.skus.length} combinações</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sabor / tamanho</th>
                <th>Variação</th>
                <th>Preço interno R$</th>
                <th>Ativo</th>
                <th>Disponível</th>
              </tr>
            </thead>
            <tbody>
              {draft.skus.map((s) => (
                <tr key={s.id}>
                  <td>
                    {draft.products.find((p) => p.id === s.productId)?.name} ·{' '}
                    {sizeLabel(s.volumeMl)}
                  </td>
                  <td>
                    <select
                      aria-label={`Açúcar ${s.id}`}
                      value={s.sugar}
                      onChange={(e) =>
                        setDraft((c) => ({
                          ...c,
                          skus: c.skus.map((x) =>
                            x.id === s.id ? { ...x, sugar: e.target.value as typeof s.sugar } : x,
                          ),
                        }))
                      }
                    >
                      <option value="unspecified">Não informado</option>
                      <option value="with">Com açúcar</option>
                      <option value="without">Sem açúcar</option>
                    </select>
                  </td>
                  <td>
                    <input
                      aria-label={`Preço ${s.id}`}
                      type="number"
                      min={0}
                      step="0.01"
                      value={s.priceCents / 100}
                      onChange={(e) =>
                        setDraft((c) => ({
                          ...c,
                          skus: c.skus.map((x) =>
                            x.id === s.id
                              ? { ...x, priceCents: Math.round(Number(e.target.value) * 100) }
                              : x,
                          ),
                        }))
                      }
                    />
                  </td>
                  {(['active', 'available'] as const).map((key) => (
                    <td key={key}>
                      <input
                        aria-label={`${key} ${s.id}`}
                        type="checkbox"
                        checked={s[key]}
                        onChange={(e) =>
                          setDraft((c) => ({
                            ...c,
                            skus: c.skus.map((x) =>
                              x.id === s.id ? { ...x, [key]: e.target.checked } : x,
                            ),
                          }))
                        }
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Novos tamanhos e variações são cadastrados no editor completo abaixo, com identificador
          único e preço próprio.
        </p>
      </div>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button className="button" disabled={busy} onClick={save}>
        {busy ? 'Salvando…' : 'Salvar catálogo e suspender aprovação'}
      </button>
      <details className="admin-panel">
        <summary>Pacotes oficiais: composição, preço fixo e fotografia</summary>
        <JsonEditor
          label="Pacotes"
          value={draft.packages}
          help="Edite preço em centavos, composição por skuId, imagem e active. Não há recálculo automático do preço fixo."
          onSave={async (packages) => {
            await onSave({ ...draft, packages });
          }}
        />
      </details>
      <details className="admin-panel">
        <summary>Cadastro completo de SKUs e produtos</summary>
        <JsonEditor
          label="Catálogo completo"
          value={draft}
          help="Permite cadastrar SKUs independentes para tamanhos e açúcar. Preserve identificadores existentes; desative registros em vez de removê-los."
          onSave={onSave}
        />
      </details>
    </>
  );
}
function SettingsEditor({
  settings,
  catalog,
  onSave,
}: {
  settings: Settings;
  catalog: Catalog;
  onSave: (s: Settings) => Promise<void>;
}) {
  const [draft, setDraft] = useState(settings);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mediaPath, setMediaPath] = useState('');
  useEffect(() => setDraft(settings), [settings]);
  const change = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    setDraft((s) => ({ ...s, [key]: value }));
  return (
    <>
      <form
        className="admin-panel"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError('');
          try {
            await onSave(draft);
          } catch (e) {
            setError((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      >
        <h2>Campanha e atendimento</h2>
        <div className="form-grid">
          <label className="field">
            WhatsApp central · 55 + DDD + número
            <input
              placeholder="Ainda não configurado"
              value={draft.whatsapp}
              onChange={(e) => change('whatsapp', e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <label className="field">
            Consumo por pessoa (ml)
            <input
              type="number"
              min={100}
              step={100}
              max={2000}
              value={draft.consumptionMl}
              onChange={(e) => change('consumptionMl', Number(e.target.value))}
            />
          </label>
          <label className="field">
            Limite técnico de convidados
            <input
              type="number"
              min={1}
              max={10000}
              value={draft.maxGuests}
              onChange={(e) => change('maxGuests', Number(e.target.value))}
            />
          </label>
          <label className="field">
            Antecedência mínima em horas
            <input
              type="number"
              min={48}
              max={720}
              value={draft.minLeadHours}
              onChange={(e) => change('minLeadHours', Number(e.target.value))}
            />
          </label>
        </div>
        <label className="check-label">
          <input
            type="checkbox"
            checked={draft.pricingApproved}
            onChange={(e) => change('pricingApproved', e.target.checked)}
          />
          Aprovo os preços importados e editados para a campanha atual.
        </label>
        <label className="check-label">
          <input
            type="checkbox"
            checked={draft.requireDocument}
            onChange={(e) => change('requireDocument', e.target.checked)}
          />
          Solicitar CPF/CNPJ por necessidade comercial.
        </label>
        <h3>Unidades</h3>
        {draft.stores.map((s, i) => (
          <fieldset key={s.id}>
            <legend>{s.name}</legend>
            <div className="form-grid">
              {(['name', 'address', 'phone'] as const).map((key) => (
                <label className="field" key={key}>
                  {key === 'name' ? 'Nome' : key === 'address' ? 'Endereço' : 'Contato da unidade'}
                  <input
                    value={s[key]}
                    onChange={(e) =>
                      change(
                        'stores',
                        draft.stores.map((x, j) => (j === i ? { ...x, [key]: e.target.value } : x)),
                      )
                    }
                  />
                </label>
              ))}
            </div>
            <label className="check-label">
              <input
                type="checkbox"
                checked={s.approved}
                onChange={(e) =>
                  change(
                    'stores',
                    draft.stores.map((x, j) =>
                      j === i ? { ...x, approved: e.target.checked } : x,
                    ),
                  )
                }
              />
              Dados verificados para publicação.
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={s.active}
                onChange={(e) =>
                  change(
                    'stores',
                    draft.stores.map((x, j) => (j === i ? { ...x, active: e.target.checked } : x)),
                  )
                }
              />
              Disponibilizar retirada.
            </label>
          </fieldset>
        ))}
        <h3>Regras de desconto</h3>
        <p>
          Apenas regras ativas e aprovadas são aplicadas. Prioridade maior vence; não há
          cumulatividade nem desconto sobre pacote oficial.
        </p>
        {draft.discounts.map((d, i) => (
          <fieldset key={d.id}>
            <legend>{d.name}</legend>
            <div className="form-grid">
              <label className="field">
                Percentual (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.01"
                  value={d.basisPoints / 100}
                  onChange={(e) =>
                    change(
                      'discounts',
                      draft.discounts.map((x, j) =>
                        j === i
                          ? { ...x, basisPoints: Math.round(Number(e.target.value) * 100) }
                          : x,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                Mínimo de embalagens
                <input
                  type="number"
                  min={1}
                  value={d.minItems}
                  onChange={(e) =>
                    change(
                      'discounts',
                      draft.discounts.map((x, j) =>
                        j === i ? { ...x, minItems: Number(e.target.value) } : x,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                Mínimo de garrafas de 5L
                <input
                  type="number"
                  min={0}
                  value={d.minFiveLiters}
                  onChange={(e) =>
                    change(
                      'discounts',
                      draft.discounts.map((x, j) =>
                        j === i ? { ...x, minFiveLiters: Number(e.target.value) } : x,
                      ),
                    )
                  }
                />
              </label>
              <label className="field">
                Abrangência
                <select
                  value={d.scope}
                  onChange={(e) =>
                    change(
                      'discounts',
                      draft.discounts.map((x, j) =>
                        j === i ? { ...x, scope: e.target.value as typeof d.scope } : x,
                      ),
                    )
                  }
                >
                  <option value="all">Todos os produtos</option>
                  <option value="five-liter">Somente garrafas de 5L</option>
                </select>
              </label>
              <label className="field">
                Prioridade
                <input
                  type="number"
                  min={0}
                  value={d.priority}
                  onChange={(e) =>
                    change(
                      'discounts',
                      draft.discounts.map((x, j) =>
                        j === i ? { ...x, priority: Number(e.target.value) } : x,
                      ),
                    )
                  }
                />
              </label>
            </div>
            <label className="check-label">
              <input
                type="checkbox"
                checked={d.approved}
                onChange={(e) =>
                  change(
                    'discounts',
                    draft.discounts.map((x, j) =>
                      j === i ? { ...x, approved: e.target.checked } : x,
                    ),
                  )
                }
              />
              Regra aprovada.
            </label>
            <label className="check-label">
              <input
                type="checkbox"
                checked={d.active}
                onChange={(e) =>
                  change(
                    'discounts',
                    draft.discounts.map((x, j) =>
                      j === i ? { ...x, active: e.target.checked } : x,
                    ),
                  )
                }
              />
              Ativar regra.
            </label>
          </fieldset>
        ))}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button className="button" disabled={busy}>
          {busy ? 'Salvando…' : 'Salvar configurações'}
        </button>
      </form>
      <div className="admin-panel">
        <h2>Fotografias e identidade</h2>
        <p>
          Envie somente arquivos reais e autorizados. Copie o caminho retornado para a fotografia
          desejada no catálogo ou na identidade abaixo.
        </p>
        <label className="field">
          Enviar imagem PNG, JPG ou WebP · até 5 MB
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setError('');
              try {
                const f = new FormData();
                f.set('file', file);
                const response = await fetch('/api/admin/media', { method: 'POST', body: f });
                const result = await response.json();
                if (!response.ok) throw new Error(result.error);
                setMediaPath(result.path);
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          />
        </label>
        {mediaPath ? (
          <>
            <p>
              Imagem enviada: <code>{mediaPath}</code>
            </p>
            <Media src={mediaPath} alt="Imagem enviada pela equipe" />
          </>
        ) : null}
        <JsonEditor
          label="Identidade e textos"
          value={draft.brand}
          help="primary e accent são cores hexadecimais; headingFont aceita fraunces ou sans. logo, campaignLogo, hero, corporate, natal e reveillon recebem caminhos /assets/ ou null."
          onSave={(brand) => onSave({ ...draft, brand })}
        />
      </div>
      <details className="admin-panel">
        <summary>Agenda, regiões, capacidade e recomendação</summary>
        <JsonEditor
          label="Operação"
          value={{
            hours: draft.hours,
            specialHours: draft.specialHours,
            blockedDates: draft.blockedDates,
            holidays: draft.holidays,
            capacity: draft.capacity,
            deliveryRegions: draft.deliveryRegions,
            campaignEnd: draft.campaignEnd,
            priorityFlavors: draft.priorityFlavors,
          }}
          help={
            'hours: dias 0 (domingo) a 6 com intervalos start/end HH:mm; [] bloqueia o dia. specialHours por AAAA-MM-DD. capacity por data em ml. deliveryRegions: [{district, feeCents}], null significa frete pendente. campaignEnd: ISO com fuso ou null. Sabores prioritários pelos IDs do catálogo.'
          }
          onSave={(operation) => onSave({ ...draft, ...operation })}
        />
      </details>
      <details className="admin-panel">
        <summary>Analytics e integrações de campanha</summary>
        <JsonEditor
          label="Rastreamento"
          value={draft.analytics}
          help="IDs GA4 e Meta Pixel opcionais. Scripts só carregam após consentimento. CAPI depende do token de servidor; conversões são enfileiradas somente após confirmação administrativa autorizada."
          onSave={(analytics) => onSave({ ...draft, analytics })}
        />
      </details>
      <ConversionDispatcher />
      <details className="admin-panel">
        <summary>Todas as configurações e cadastro adicional de PDVs</summary>
        <JsonEditor
          label="Configurações completas"
          value={draft}
          help="Editor avançado validado no servidor. Não coloque credenciais aqui. Dados pendentes não devem ser marcados como aprovados sem conferência."
          onSave={onSave}
        />
      </details>
    </>
  );
}
