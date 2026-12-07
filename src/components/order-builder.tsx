'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  GlassWater,
  MessageCircle,
  Users,
  Droplets,
  ChevronLeft,
} from 'lucide-react';
import type { Line, OrderInput, PublicCatalog, PublicSettings } from '@/lib/types';
import { formatVolume, occasions } from '@/lib/types';
import { mergeLines, orderVolume, sameComposition } from '@/lib/recommendation';
import { validateSchedule } from '@/lib/scheduling';
import { api } from '@/lib/client-api';
import { local as localStorage } from '@/lib/storage';
import { Brand } from './brand';
import { ProductPicker, CartItems } from './product-picker';
import { TrackingProvider, useTracking } from './tracking';
type Cart = {
  occasion: string;
  guests: number | null;
  items: Line[];
  packageId: string | null;
  type: 'pf' | 'pj';
  key: string;
  preferences: string[];
};
type Initial = {
  occasion?: string;
  guests?: string;
  package?: string;
  type?: string;
  manual?: string;
  customize?: string;
  product?: string;
};
const labels = ['Ocasião', 'Convidados', 'Encomenda', 'Agendamento', 'Contato', 'Revisão'];
const emptySchedule: OrderInput['schedule'] = {
  mode: 'pickup',
  date: '',
  time: '',
  storeId: '',
  cep: '',
  street: '',
  number: '',
  district: '',
  complement: '',
  reference: '',
  notes: '',
};
const emptyCustomer = { name: '', company: '', phone: '', document: '' };
function Builder({
  catalog,
  settings,
  initial,
}: {
  catalog: PublicCatalog;
  settings: PublicSettings;
  initial: Initial;
}) {
  const [cart, setCart] = useState<Cart>({
    occasion: '',
    guests: null,
    items: [],
    packageId: null,
    type: 'pf',
    key: '',
    preferences: [],
  });
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [furthest, setFurthest] = useState(0);
  const [schedule, setSchedule] = useState(emptySchedule);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [privacy, setPrivacy] = useState(false);
  const [website, setWebsite] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [alternative, setAlternative] = useState(0);
  const [suggested, setSuggested] = useState(false);
  const [result, setResult] = useState<{
    code: string;
    receipt: string;
    message: string;
    whatsappUrl: string | null;
  } | null>(null);
  const [notice, setNotice] = useState('');
  const locked = useRef(false);
  const tracking = useTracking();
  const track = tracking.track;
  const started = useRef(false);
  useEffect(() => {
    let saved: Partial<Cart> = {};
    try {
      const raw = JSON.parse(localStorage.getItem('mix-cart-v1') || 'null');
      if (
        raw &&
        Array.isArray(raw.items) &&
        raw.items.every(
          (i: Line) =>
            typeof i.skuId === 'string' &&
            Number.isInteger(i.quantity) &&
            i.quantity > 0 &&
            i.quantity <= 10000,
        )
      )
        saved = {
          occasion: typeof raw.occasion === 'string' ? raw.occasion : '',
          guests: Number.isInteger(raw.guests) && raw.guests > 0 ? raw.guests : null,
          items: raw.items,
          packageId: typeof raw.packageId === 'string' ? raw.packageId : null,
          type: raw.type === 'pj' ? 'pj' : 'pf',
          key: typeof raw.key === 'string' && /^[0-9a-f-]{36}$/.test(raw.key) ? raw.key : undefined,
          preferences: Array.isArray(raw.preferences)
            ? raw.preferences.filter((p: unknown) => typeof p === 'string')
            : [],
        };
    } catch {}
    const pack = catalog.packages.find((p) => p.id === initial.package && p.available);
    const sku = initial.product
      ? catalog.skus.find(
          (s) => s.productId === initial.product && s.available && s.volumeMl === 5000,
        ) || catalog.skus.find((s) => s.productId === initial.product && s.available)
      : null;
    const initialGuests =
      initial.guests && Number.isInteger(Number(initial.guests)) && Number(initial.guests) > 0
        ? Number(initial.guests)
        : null;
    setCart({
      occasion:
        initial.occasion && occasions.includes(initial.occasion as (typeof occasions)[number])
          ? initial.occasion
          : saved.occasion || '',
      guests: pack?.guests || initialGuests || saved.guests || null,
      items:
        pack?.items.map((i) => ({ ...i })) ||
        (sku ? [{ skuId: sku.id, quantity: 1 }] : saved.items) ||
        [],
      packageId: pack?.id || saved.packageId || null,
      type: initial.type === 'pj' ? 'pj' : saved.type || 'pf',
      key: saved.key || crypto.randomUUID(),
      preferences: saved.preferences || [],
    });
    if (initial.manual) setCart((c) => ({ ...c, guests: null }));
    if (initial.customize)
      setNotice(
        'Personalize os sabores abaixo. O pacote original fica como referência da sua escolha.',
      );
    setLoaded(true);
  }, [catalog, initial]);
  useEffect(() => {
    if (loaded) localStorage.setItem('mix-cart-v1', JSON.stringify(cart));
  }, [cart, loaded]);
  useEffect(() => {
    if (loaded && tracking.consent && !started.current) {
      started.current = true;
      track('order_started');
      if (initial.package) track('package_selected', { packageId: initial.package });
      if (initial.occasion) track('occasion_selected', { occasion: initial.occasion });
    }
  }, [loaded, tracking.consent, track, initial]);
  const volume = orderVolume(cart.items, catalog.skus);
  const units = cart.items.reduce((s, i) => s + i.quantity, 0);
  const target = cart.guests ? cart.guests * settings.consumptionMl : null;
  const reference = catalog.packages.find((p) => p.id === cart.packageId);
  const fixed = reference && sameComposition(cart.items, reference.items);
  const below = target && volume < target;
  function editCart(update: Partial<Cart>) {
    setCart((c) => ({ ...c, ...update }));
    setError('');
  }
  function changeItem(skuId: string, quantity: number) {
    if (quantity > 10000) return;
    if (reference && fixed) track('package_customized', { packageId: reference.id });
    setCart((c) => ({
      ...c,
      items: quantity
        ? c.items.map((i) => (i.skuId === skuId ? { ...i, quantity } : i))
        : c.items.filter((i) => i.skuId !== skuId),
    }));
    if (!quantity) track('product_removed', { skuId });
  }
  async function suggestion(alt = 0) {
    if (!cart.guests || cart.guests > settings.maxGuests || !Number.isInteger(cart.guests))
      throw new Error(
        `Informe de 1 a ${settings.maxGuests} convidados ou escolha a montagem manual.`,
      );
    setBusy(true);
    try {
      const data = await api<{ items: Line[]; packageId: string | null }>('/api/recommend', {
        guests: cart.guests,
        preferences: cart.preferences,
        alternative: alt,
      });
      editCart({ items: data.items, packageId: data.packageId || cart.packageId });
      track('recommendation_generated', { guests: cart.guests });
      setSuggested(true);
      setAlternative(alt);
      setNotice('Uma sugestão para o seu encontro. Ajuste sabores e embalagens à vontade.');
    } finally {
      setBusy(false);
    }
  }
  async function next() {
    setError('');
    try {
      if (step === 0) {
        if (!cart.occasion) throw new Error('Escolha a ocasião que vamos celebrar.');
        track('occasion_selected', { occasion: cart.occasion });
      }
      if (step === 1) {
        if (cart.guests !== null) {
          if (!Number.isInteger(cart.guests) || cart.guests < 1 || cart.guests > settings.maxGuests)
            throw new Error(`Informe de 1 a ${settings.maxGuests} convidados.`);
          track('guest_count_defined', { guests: cart.guests });
          if (!cart.items.length) await suggestion();
        }
      }
      if (step === 2) {
        if (!cart.items.length) throw new Error('Adicione ao menos um produto à encomenda.');
        if (
          cart.items.some(
            (i) => !catalog.skus.some((s) => s.id === i.skuId && s.available && s.active),
          )
        )
          throw new Error('Revise os produtos indisponíveis antes de continuar.');
        if (suggested) track('recommendation_accepted');
        track('order_builder_completed');
      }
      if (step === 3) {
        validateSchedule(schedule, settings);
        if (
          schedule.mode === 'delivery' &&
          (!schedule.street.trim() || !schedule.number.trim() || !schedule.district.trim())
        )
          throw new Error('Informe rua, número e bairro para a entrega.');
        track('scheduling_completed');
        track('checkout_started');
      }
      if (step === 4) {
        if (customer.name.trim().length < 2) throw new Error('Informe seu nome.');
        if (!/^(55)?[1-9]\d{9,10}$/.test(customer.phone.replace(/\D/g, '')))
          throw new Error('Informe um WhatsApp válido com DDD.');
        if (cart.type === 'pj' && customer.company.trim().length < 2)
          throw new Error('Informe o nome da empresa.');
        if (settings.requireDocument && !customer.document.trim())
          throw new Error('Informe o documento solicitado pela equipe.');
      }
      setStep((s) => Math.min(5, s + 1));
      setFurthest((s) => Math.max(s, step + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function submit() {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError('');
    try {
      if (!privacy)
        throw new Error('Confirme que leu o aviso de privacidade para enviar a solicitação.');
      const input: OrderInput = {
        idempotencyKey: cart.key,
        occasion: cart.occasion,
        guests: cart.guests,
        packageId: cart.packageId,
        items: cart.items,
        schedule,
        customer: { ...customer, type: cart.type },
        privacy,
        website,
        consent: tracking.consent,
        visitorId: tracking.visitorId,
        sessionId: tracking.sessionId,
        attribution: tracking.attribution,
      };
      const response = await api<NonNullable<typeof result>>('/api/orders', input);
      setResult(response);
      localStorage.removeItem('mix-cart-v1');
      if (response.whatsappUrl) await openWhatsapp(response);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      locked.current = false;
    }
  }
  async function openWhatsapp(saved: NonNullable<typeof result> | null = result) {
    if (!saved) return;
    setBusy(true);
    setError('');
    try {
      const { url } = await api<{ url: string }>('/api/orders/whatsapp', {
        receipt: saved.receipt,
      });
      window.location.assign(url);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(result!.message);
      setNotice('Resumo copiado. Cole e envie para a equipe.');
    } catch {
      setNotice('Selecione o resumo abaixo e copie manualmente.');
    }
  }
  const scheduleField = (key: keyof typeof schedule, label: string, required = false) => (
    <label className="field" key={key}>
      {label}
      <input
        value={schedule[key]}
        required={required}
        maxLength={key === 'notes' ? 1000 : 200}
        onChange={(e) => setSchedule((s) => ({ ...s, [key]: e.target.value }))}
      />
    </label>
  );
  if (!loaded)
    return (
      <main id="conteudo" className="container loading">
        Preparando sua encomenda…
      </main>
    );
  if (result)
    return (
      <main id="conteudo" className="completion container">
        <CheckCircle2 size={52} />
        <p className="section-context">Solicitação salva · {result.code}</p>
        <h1>
          Seu encontro está
          <br />
          um passo mais perto.
        </h1>
        <p>
          <strong>Envie a mensagem pelo WhatsApp para continuar o atendimento.</strong> A
          solicitação ainda precisa da confirmação de valores, data e disponibilidade pela equipe.
        </p>
        {result.whatsappUrl ? (
          <button className="button" onClick={() => void openWhatsapp()} disabled={busy}>
            <MessageCircle size={20} />
            Abrir WhatsApp e continuar
          </button>
        ) : (
          <div className="info-note">
            <strong>O WhatsApp central ainda está em configuração.</strong>
            <p>
              Sua solicitação foi salva. Guarde o código {result.code} e consulte a equipe pelos
              canais oficiais da Casa de Sucos Mix.
            </p>
          </div>
        )}
        <button className="button outline" onClick={copy}>
          <Copy size={18} />
          Copiar resumo
        </button>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <p role="status">{notice}</p>
        <details>
          <summary>Ver resumo da solicitação</summary>
          <pre className="message-preview">{result.message}</pre>
        </details>
        <p>
          <a href="/encomenda" onClick={() => localStorage.removeItem('mix-cart-v1')}>
            Montar outra encomenda
          </a>
        </p>
      </main>
    );
  return (
    <main id="conteudo" className="builder-main container">
      <div className="builder-title">
        <a className="back-link" href="/">
          <ChevronLeft size={16} />
          Voltar à campanha
        </a>
        <h1>Vamos celebrar do seu jeito.</h1>
        <p>Um bom encontro começa com uma boa escolha.</p>
      </div>
      <nav className="stepper" aria-label="Etapas da encomenda">
        {labels.map((label, i) => (
          <button
            key={label}
            disabled={i > furthest}
            aria-current={step === i ? 'step' : undefined}
            className={i === step ? 'active' : i < step ? 'done' : ''}
            onClick={() => {
              setStep(i);
              setError('');
            }}
          >
            <span>{i < step ? <Check size={16} /> : i + 1}</span>
            {label}
          </button>
        ))}
      </nav>
      <div className="builder-grid">
        <section className="builder-content" aria-label={labels[step]}>
          <div className="builder-section-title">
            <span>Etapa {step + 1} de 6</span>
            <h2>
              {
                [
                  'Qual momento vamos celebrar?',
                  'Quantas pessoas estarão com você?',
                  'Os sabores do seu encontro.',
                  'Quando e onde vamos nos encontrar?',
                  'Como a equipe pode falar com você?',
                  'Tudo pronto para a sua celebração?',
                ][step]
              }
            </h2>
          </div>
          {step === 0 ? (
            <div className="occasion-options">
              {occasions.map((o) => (
                <button
                  key={o}
                  className={cart.occasion === o ? 'option selected' : 'option'}
                  onClick={() => editCart({ occasion: o })}
                >
                  {o}
                  {cart.occasion === o ? <Check size={20} /> : null}
                </button>
              ))}
            </div>
          ) : null}
          {step === 1 ? (
            <>
              <p>
                Usamos {settings.consumptionMl} ml por pessoa como referência. Você pode ajustar a
                sugestão depois.
              </p>
              <div className="quick-choices">
                {[25, 50, 100, 150].map((n) => (
                  <button
                    className={cart.guests === n ? 'choice selected' : 'choice'}
                    key={n}
                    onClick={() => editCart({ guests: n })}
                  >
                    {n} pessoas
                  </button>
                ))}
              </div>
              <label className="field">
                Quantidade de convidados
                <input
                  type="number"
                  placeholder="Ex.: 35"
                  min={1}
                  max={settings.maxGuests}
                  step={1}
                  value={cart.guests ?? ''}
                  onChange={(e) =>
                    editCart({ guests: e.target.value ? e.target.valueAsNumber : null })
                  }
                />
              </label>
              {cart.guests && cart.guests > 0 ? (
                <p className="guest-estimate">
                  Para {cart.guests} convidados:{' '}
                  <strong>{formatVolume(cart.guests * settings.consumptionMl)}</strong>
                </p>
              ) : null}
              <button
                className="text-link"
                onClick={() => {
                  editCart({ guests: null });
                  setStep(2);
                  setFurthest((s) => Math.max(s, 2));
                }}
              >
                Prefiro montar manualmente, sem calculadora
              </button>
              <details className="preferences">
                <summary>Tenho sabores favoritos</summary>
                <p>A sugestão usará apenas os sabores selecionados.</p>
                <div className="check-options">
                  {catalog.products.map((p) => (
                    <label key={p.id}>
                      <input
                        type="checkbox"
                        checked={cart.preferences.includes(p.id)}
                        onChange={(e) =>
                          editCart({
                            preferences: e.target.checked
                              ? [...cart.preferences, p.id]
                              : cart.preferences.filter((x) => x !== p.id),
                          })
                        }
                      />
                      {p.name}
                    </label>
                  ))}
                </div>
              </details>
            </>
          ) : null}
          {step === 2 ? (
            <>
              {notice ? (
                <p className="info-note" role="status">
                  {notice}
                </p>
              ) : null}
              {cart.items.length ? (
                <>
                  <div className="selection-header">
                    <h3>Sua seleção</h3>
                    <span>
                      {fixed
                        ? 'Pacote oficial'
                        : reference
                          ? 'Pacote personalizado'
                          : 'Encomenda personalizada'}
                    </span>
                  </div>
                  <CartItems items={cart.items} catalog={catalog} onChange={changeItem} />
                </>
              ) : (
                <p className="empty">Seu encontro está esperando os primeiros sabores.</p>
              )}
              {cart.guests ? (
                <div className="suggestion-actions">
                  <button
                    className="button outline small"
                    disabled={busy}
                    onClick={() => {
                      setError('');
                      suggestion(alternative + 1).catch((e) => setError(e.message));
                    }}
                  >
                    Sugerir outra combinação
                  </button>
                  <button
                    className="text-link"
                    disabled={busy}
                    onClick={() => {
                      setError('');
                      suggestion(0).catch((e) => setError(e.message));
                    }}
                  >
                    Usar sugestão inicial
                  </button>
                </div>
              ) : null}
              <details className="official-chooser">
                <summary>Escolher um dos quatro pacotes oficiais</summary>
                {catalog.packages.map((p) => (
                  <button
                    className="option"
                    disabled={!p.available}
                    key={p.id}
                    onClick={() => {
                      editCart({
                        items: p.items.map((i) => ({ ...i })),
                        packageId: p.id,
                        guests: p.guests,
                      });
                      track('package_selected', { packageId: p.id });
                    }}
                  >
                    {p.guests} pessoas · {formatVolume(orderVolume(p.items, catalog.skus))}
                    {!p.available ? ' · indisponível' : ''}
                  </button>
                ))}
              </details>
              <h3 className="picker-heading">Adicione mais sabores</h3>
              <ProductPicker
                catalog={catalog}
                onAdd={(skuId, quantity) => {
                  if (reference && fixed) track('package_customized', { packageId: reference.id });
                  setCart((c) => ({ ...c, items: mergeLines([...c.items, { skuId, quantity }]) }));
                  track('product_added', { skuId, quantity });
                  setNotice('Sabor adicionado à sua encomenda.');
                }}
              />
            </>
          ) : null}
          {step === 3 ? (
            <>
              <div className="segmented">
                <button
                  className={schedule.mode === 'pickup' ? 'active' : ''}
                  onClick={() => setSchedule((s) => ({ ...s, mode: 'pickup' }))}
                >
                  Retirada no PDV
                </button>
                <button
                  className={schedule.mode === 'delivery' ? 'active' : ''}
                  onClick={() => setSchedule((s) => ({ ...s, mode: 'delivery' }))}
                >
                  Receber por entrega
                </button>
              </div>
              <div className="form-grid">
                <label className="field">
                  Data solicitada
                  <input
                    type="date"
                    value={schedule.date}
                    onChange={(e) => setSchedule((s) => ({ ...s, date: e.target.value }))}
                    min={new Intl.DateTimeFormat('en-CA', {
                      timeZone: 'America/Fortaleza',
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                    }).format(new Date(Date.now() + 48 * 3600000))}
                  />
                </label>
                <label className="field">
                  Horário solicitado
                  <input
                    type="time"
                    value={schedule.time}
                    onChange={(e) => setSchedule((s) => ({ ...s, time: e.target.value }))}
                  />
                </label>
              </div>
              {schedule.mode === 'pickup' ? (
                <>
                  <label className="field">
                    Unidade para retirada
                    <select
                      value={schedule.storeId}
                      onChange={(e) => setSchedule((s) => ({ ...s, storeId: e.target.value }))}
                    >
                      <option value="">Selecione a unidade</option>
                      {settings.stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  {!settings.stores.length ? (
                    <p className="info-note">
                      As unidades aguardam validação da equipe para receber solicitações de
                      retirada. Você pode escolher entrega.
                    </p>
                  ) : (
                    <p className="subtle">
                      {settings.stores.find((s) => s.id === schedule.storeId)?.address}
                    </p>
                  )}
                </>
              ) : (
                <div className="form-grid">
                  {scheduleField('cep', 'CEP')}
                  {scheduleField('street', 'Rua', true)}
                  {scheduleField('number', 'Número', true)}
                  {settings.deliveryDistricts.length ? (
                    <label className="field">
                      Bairro
                      <select
                        value={schedule.district}
                        onChange={(e) => setSchedule((s) => ({ ...s, district: e.target.value }))}
                      >
                        <option value="">Selecione o bairro</option>
                        {settings.deliveryDistricts.map((d) => (
                          <option key={d}>{d}</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    scheduleField('district', 'Bairro', true)
                  )}
                  {scheduleField('complement', 'Complemento')}
                  {scheduleField('reference', 'Referência')}
                </div>
              )}
              <label className="field">
                Observações
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={schedule.notes}
                  onChange={(e) => setSchedule((s) => ({ ...s, notes: e.target.value }))}
                />
              </label>
              <p className="info-note">
                Antecedência mínima de 48 horas corridas, no horário de São Luís. O agendamento
                solicitado depende da confirmação da equipe.
                {!Object.keys(settings.hours).length
                  ? ' Os horários de atendimento ainda serão confirmados.'
                  : ''}
              </p>
            </>
          ) : null}
          {step === 4 ? (
            <>
              <div className="segmented">
                <button
                  className={cart.type === 'pf' ? 'active' : ''}
                  onClick={() => editCart({ type: 'pf' })}
                >
                  Pessoa física
                </button>
                <button
                  className={cart.type === 'pj' ? 'active' : ''}
                  onClick={() => editCart({ type: 'pj' })}
                >
                  Pessoa jurídica
                </button>
              </div>
              {cart.type === 'pj' ? (
                <label className="field">
                  Nome da empresa
                  <input
                    autoComplete="organization"
                    value={customer.company}
                    onChange={(e) => setCustomer((s) => ({ ...s, company: e.target.value }))}
                    maxLength={200}
                  />
                </label>
              ) : null}
              <label className="field">
                {cart.type === 'pj' ? 'Nome do responsável' : 'Seu nome'}
                <input
                  autoComplete="name"
                  value={customer.name}
                  onChange={(e) => setCustomer((s) => ({ ...s, name: e.target.value }))}
                  maxLength={200}
                />
              </label>
              <label className="field">
                WhatsApp com DDD
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="(98) 99999-9999"
                  value={customer.phone}
                  onChange={(e) => setCustomer((s) => ({ ...s, phone: e.target.value }))}
                  maxLength={20}
                />
              </label>
              {settings.requireDocument ? (
                <label className="field">
                  {cart.type === 'pf' ? 'CPF' : 'CNPJ'}
                  <input
                    inputMode={cart.type === 'pf' ? 'numeric' : 'text'}
                    value={customer.document}
                    onChange={(e) => setCustomer((s) => ({ ...s, document: e.target.value }))}
                    maxLength={20}
                  />
                </label>
              ) : null}
              <div className="honeypot" aria-hidden="true">
                <label>
                  Seu site
                  <input
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </label>
              </div>
              <p className="info-note">
                Usaremos seus dados para responder à solicitação, elaborar o orçamento e organizar a
                encomenda. Nenhuma conta é necessária.{' '}
                <a href="/privacidade" target="_blank">
                  Leia o aviso de privacidade
                </a>
                .
              </p>
            </>
          ) : null}
          {step === 5 ? (
            <>
              <p>Confira os detalhes. Os valores serão confirmados pela equipe no WhatsApp.</p>
              <CartItems items={cart.items} catalog={catalog} />
              <dl className="review-details">
                <dt>Ocasião</dt>
                <dd>{cart.occasion}</dd>
                <dt>Convidados</dt>
                <dd>{cart.guests || 'Montagem manual'}</dd>
                <dt>Data e horário</dt>
                <dd>
                  {schedule.date.split('-').reverse().join('/')} às {schedule.time}
                </dd>
                <dt>Recebimento</dt>
                <dd>
                  {schedule.mode === 'pickup'
                    ? `Retirada — ${settings.stores.find((s) => s.id === schedule.storeId)?.name}`
                    : `Entrega — ${schedule.street}, ${schedule.number}, ${schedule.district}`}
                </dd>
                <dt>Contato</dt>
                <dd>
                  {customer.name} · {customer.phone}
                  {cart.type === 'pj' ? ` · ${customer.company}` : ''}
                </dd>
                <dt>Observações</dt>
                <dd>{schedule.notes || 'Nenhuma.'}</dd>
              </dl>
              <label className="check-label">
                <input
                  type="checkbox"
                  checked={privacy}
                  onChange={(e) => setPrivacy(e.target.checked)}
                />
                <span>
                  Li o{' '}
                  <a href="/privacidade" target="_blank">
                    aviso de privacidade
                  </a>{' '}
                  e entendi que esta solicitação depende de confirmação comercial.
                </span>
              </label>
            </>
          ) : null}
          {error ? (
            <p className="error error-box" role="alert">
              {error}
            </p>
          ) : null}
          <div className="builder-navigation">
            {step > 0 ? (
              <button
                className="button outline"
                onClick={() => {
                  setStep((s) => s - 1);
                  setError('');
                }}
                disabled={busy}
              >
                Voltar
              </button>
            ) : null}
            <button className="button" disabled={busy} onClick={step === 5 ? submit : next}>
              {busy
                ? 'Só um instante…'
                : step === 5
                  ? 'Salvar e abrir WhatsApp'
                  : step === 1 && cart.guests && !cart.items.length
                    ? 'Encontrar minha combinação'
                    : 'Continuar'}
            </button>
          </div>
        </section>
        <aside className="order-summary">
          <p className="summary-label">O seu encontro, até aqui</p>
          <h2>Resumo da encomenda</h2>
          {cart.occasion ? <p className="summary-occasion">{cart.occasion}</p> : null}
          <div className="summary-volume">
            <Droplets size={24} />
            <strong>{formatVolume(volume)}</strong>
            <span>de sabores para compartilhar</span>
          </div>
          <div className="summary-facts">
            <span>
              <GlassWater size={18} />
              <strong>{Math.floor(volume / 200)}</strong> copos de 200 ml
            </span>
            <span>
              <Users size={18} />
              <strong>{Math.floor(volume / settings.consumptionMl)}</strong> pessoas estimadas
            </span>
          </div>
          <p>
            {units} {units === 1 ? 'embalagem selecionada' : 'embalagens selecionadas'}
          </p>
          {target ? (
            <div className="volume-guidance">
              <span>Recomendação: {formatVolume(target)}</span>
              <p>
                {below
                  ? `Sua encomenda está ${formatVolume(target - volume)} abaixo da sugestão. Você pode complementar ou continuar assim.`
                  : volume === target
                    ? 'A combinação atende à quantidade sugerida.'
                    : `Você tem ${formatVolume(volume - target)} além da sugestão.`}
              </p>
            </div>
          ) : null}
          <button
            className="button summary-continue"
            onClick={step === 5 ? submit : next}
            disabled={busy}
          >
            {busy ? 'Aguarde…' : step === 5 ? 'Salvar e abrir WhatsApp' : 'Continuar'}
          </button>
          <p className="summary-footnote">
            Sem pedido mínimo.
            <br />
            Orçamento e confirmação pelo WhatsApp.
          </p>
        </aside>
      </div>
      <div className="mobile-order-bar">
        <div>
          <strong>{formatVolume(volume)}</strong>
          <span>
            {units} embalagens · etapa {step + 1}/6
          </span>
        </div>
        <button className="button small" onClick={step === 5 ? submit : next} disabled={busy}>
          {busy ? 'Aguarde…' : step === 5 ? 'Salvar e abrir WhatsApp' : 'Continuar'}
        </button>
      </div>
    </main>
  );
}
export function OrderBuilder({
  catalog,
  settings,
  initial,
}: {
  catalog: PublicCatalog;
  settings: PublicSettings;
  initial: Initial;
}) {
  return (
    <TrackingProvider config={settings.tracking}>
      <div
        className="builder-shell"
        style={
          {
            '--primary': settings.brand.primary,
            '--accent': settings.brand.accent,
            '--heading':
              settings.brand.headingFont === 'sans'
                ? 'DM Sans, sans-serif'
                : 'Fraunces, Georgia, serif',
          } as CSSProperties
        }
      >
        <header className="site-header">
          <div className="container nav">
            <Brand logo={settings.brand.logo} />
            <span className="builder-header-note">Dezembro Mix · bons encontros começam aqui</span>
          </div>
        </header>
        <Builder catalog={catalog} settings={settings} initial={initial} />
      </div>
    </TrackingProvider>
  );
}
