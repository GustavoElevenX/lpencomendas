'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check, ChevronDown, Minus, Plus, Search, ShoppingBag } from 'lucide-react';
import type { Line, Product, PublicCatalog, PublicSettings, PublicSku } from '@/lib/types';
import { formatVolume, sizeLabel, sugarLabel } from '@/lib/types';
import { lineKey, orderVolume, replaceLine, sameComposition } from '@/lib/recommendation';
import { emptyCart, readCart, type Cart } from '@/lib/cart';
import { local } from '@/lib/storage';
import { api } from '@/lib/client-api';
import { depositNotice } from '@/lib/payment';
import { Media } from './media';
import { CartItems } from './product-picker';
import { useTracking } from './tracking';
import { useSugarSelection } from './use-sugar-selection';

function FlavorChoice({
  product,
  choices,
  cart,
  ready,
  onChange,
}: {
  product: Product;
  choices: PublicSku[];
  cart: Cart;
  ready: boolean;
  onChange: (skuId: string, quantity: number, sugar?: Line['sugar']) => void;
}) {
  const selection = useSugarSelection(choices, 1000);
  const current = selection.selected?.sku;
  const selectedKey = lineKey({ skuId: current?.id || '', sugar: selection.requestSugar });
  const quantity = cart.items.find((i) => lineKey(i) === selectedKey)?.quantity || 0;
  return (
    <article className={`quick-flavor${quantity ? ' is-selected' : ''}`}>
      {product.image ? (
        <Media
          src={current?.image || product.image}
          alt={`Suco de ${product.name}`}
          sizes="(max-width: 650px) 72px, 90px"
        />
      ) : (
        <div className="quick-flavor-no-photo">{product.name}</div>
      )}
      <div className="quick-flavor-content">
        <h3>{product.name}</h3>
        <label className="sr-only" htmlFor={`size-${product.id}`}>
          Embalagem de {product.name}
        </label>
        <select
          id={`size-${product.id}`}
          value={selection.volume ?? ''}
          disabled={!selection.volumes.length}
          onChange={(e) => selection.setVolume(Number(e.target.value))}
        >
          {!selection.volumes.length ? <option>Indisponível</option> : null}
          {selection.volumes.map((volume) => (
            <option key={volume} value={volume}>
              {sizeLabel(volume)}
            </option>
          ))}
        </select>
        <label className="quick-sugar-label" htmlFor={`sugar-${product.id}`}>
          Açúcar
        </label>
        <select
          id={`sugar-${product.id}`}
          value={selection.selected?.sugar || ''}
          disabled={!selection.choices.length}
          onChange={(e) => selection.setSugar(e.target.value as NonNullable<Line['sugar']>)}
          aria-label={`Açúcar de ${product.name}`}
        >
          <option value="">Selecione</option>
          {selection.choices.map((choice) => (
            <option key={choice.sugar} value={choice.sugar}>
              {sugarLabel(choice.sugar)}
            </option>
          ))}
        </select>
        {quantity ? (
          <div className="quick-quantity">
            <button
              aria-label={`Diminuir ${product.name}`}
              onClick={() => current && onChange(current.id, quantity - 1, selection.requestSugar)}
            >
              <Minus size={16} />
            </button>
            <span aria-live="polite">{quantity}</span>
            <button
              aria-label={`Aumentar ${product.name}`}
              disabled={quantity >= 10000}
              onClick={() => current && onChange(current.id, quantity + 1, selection.requestSugar)}
            >
              <Plus size={16} />
            </button>
          </div>
        ) : (
          <button
            className="quick-add"
            disabled={!ready || !current}
            onClick={() => current && onChange(current.id, 1, selection.requestSugar)}
            aria-label={`Adicionar ${product.name}`}
          >
            <Plus size={16} /> {selection.volumes.length ? 'Adicionar' : 'Indisponível'}
          </button>
        )}
      </div>
    </article>
  );
}

export function QuickOrder({
  catalog,
  settings,
}: {
  catalog: PublicCatalog;
  settings: PublicSettings;
}) {
  const router = useRouter();
  const { track } = useTracking();
  const [cart, setCart] = useState<Cart>(emptyCart);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState<'flavors' | 'packages'>('packages');
  const [all, setAll] = useState(false);
  const [search, setSearch] = useState('');
  const [guests, setGuests] = useState(25);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [guideOpen, setGuideOpen] = useState(true);
  const [notice, setNotice] = useState('');
  const catalogHeading = useRef<HTMLHeadingElement>(null);
  const customHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const saved = readCart();
    setCart(saved);
    if (saved.items.length) setGuideOpen(false);
    if (saved.guests) setGuests(saved.guests);
    setReady(true);
  }, []);
  useEffect(() => {
    if (ready) local.setItem('mix-cart-v1', JSON.stringify(cart));
  }, [cart, ready]);
  const volume = orderVolume(cart.items, catalog.skus);
  const units = cart.items.reduce((sum, i) => sum + i.quantity, 0);
  const firstFlavors = ['laranja', 'acerola', 'maracuja', 'goiaba', 'uva', 'cupuacu'];
  const orderedProducts = [
    ...firstFlavors.flatMap((id) => catalog.products.filter((p) => p.id === id)),
    ...catalog.products.filter((p) => !firstFlavors.includes(p.id)),
  ];
  const filtered = orderedProducts.filter((p) =>
    p.name.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR').trim()),
  );
  const visible = search || all ? filtered : filtered.slice(0, 6);
  const validGuests = Number.isInteger(guests) && guests > 0 && guests <= settings.maxGuests;
  const target = cart.guests ? cart.guests * settings.consumptionMl : null;
  function startCustom() {
    setTab('flavors');
    setGuideOpen(true);
    setNotice('');
    requestAnimationFrame(() => {
      customHeading.current?.focus({ preventScroll: true });
      customHeading.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
    });
  }
  function showSelection(selection: 'flavors' | 'packages') {
    setTab(selection);
    setGuideOpen(false);
    requestAnimationFrame(() => {
      catalogHeading.current?.focus({ preventScroll: true });
      catalogHeading.current?.scrollIntoView({
        block: 'start',
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant'
          : 'smooth',
      });
    });
  }
  function change(skuId: string, quantity: number, sugar?: Line['sugar']) {
    if (!Number.isInteger(quantity) || quantity < 0 || quantity > 10000) return;
    setCart((c) => ({
      ...c,
      items: quantity
        ? c.items.some((i) => lineKey(i) === lineKey({ skuId, sugar }))
          ? c.items.map((i) => (lineKey(i) === lineKey({ skuId, sugar }) ? { ...i, quantity } : i))
          : [...c.items, { skuId, quantity, ...(sugar ? { sugar } : {}) }]
        : c.items.filter((i) => lineKey(i) !== lineKey({ skuId, sugar })),
    }));
    setError('');
    track(quantity ? 'product_added' : 'product_removed', { skuId, quantity });
  }
  async function suggest() {
    if (!Number.isInteger(guests) || guests < 1 || guests > settings.maxGuests) {
      setError(`Informe de 1 a ${settings.maxGuests} pessoas.`);
      return;
    }
    setError('');
    setBusy(true);
    try {
      const data = await api<{ items: Cart['items']; packageId: string | null }>('/api/recommend', {
        guests,
        preferences: [],
        alternative: 0,
      });
      setCart((c) => ({ ...c, items: data.items, packageId: data.packageId, guests }));
      track('recommendation_generated', { guests });
      setNotice(
        `Uma sugestão para ${guests} pessoas. Você pode trocar os sabores, mudar os tamanhos ou ajustar as quantidades abaixo.`,
      );
      showSelection('flavors');
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : 'Não foi possível sugerir uma combinação. Tente novamente.',
      );
    } finally {
      setBusy(false);
    }
  }
  function checkout() {
    if (!cart.items.length) return;
    if (
      cart.items.some((i) => !catalog.skus.some((s) => s.id === i.skuId && s.available && s.active))
    ) {
      setError('Remova os produtos indisponíveis antes de continuar.');
      return;
    }
    local.setItem('mix-cart-v1', JSON.stringify(cart));
    if (local.getItem('mix-cart-v1') !== JSON.stringify(cart)) {
      setError('Habilite o armazenamento do navegador para continuar com sua seleção.');
      return;
    }
    track('order_builder_completed');
    router.push('/encomenda?rapido=1');
  }
  const continueButton = (
    <button className="button" disabled={!ready || !units || busy} onClick={checkout}>
      Continuar pedido <ArrowRight size={18} />
    </button>
  );
  return (
    <>
      {tab === 'flavors' ? (
        <section
          className={`quick-start${guideOpen ? '' : ' is-collapsed'}`}
          aria-label="Ajuda para escolher a quantidade"
        >
          <div className="quick-start-copy">
            <h2 ref={customHeading} tabIndex={-1}>
              {guideOpen
                ? 'Para quantas pessoas vamos preparar?'
                : 'Quer uma ajuda com a quantidade?'}
            </h2>
            <p>
              {guideOpen
                ? `Usamos ${settings.consumptionMl} ml por pessoa como referência. A sugestão é um ponto de partida: você pode personalizar tudo.`
                : 'Conte quantas pessoas estarão no encontro e veja uma sugestão de sucos.'}
            </p>
            <div className="quick-start-shortcuts">
              {guideOpen ? (
                <>
                  <button onClick={() => showSelection('flavors')}>
                    Já sei o que quero: escolher sabores <ArrowRight size={15} />
                  </button>
                  <button onClick={() => showSelection('packages')}>
                    Prefiro ver os pacotes prontos
                  </button>
                </>
              ) : (
                <button
                  onClick={() => {
                    setGuideOpen(true);
                    setError('');
                  }}
                >
                  Calcular para meu encontro
                </button>
              )}
            </div>
          </div>
          {guideOpen ? (
            <div className="quick-start-form">
              <div className="quick-guest-choices" aria-label="Quantidades de convidados">
                {[25, 50, 100, 150].map((n) => (
                  <button
                    key={n}
                    aria-label={`${n} pessoas`}
                    aria-pressed={guests === n}
                    onClick={() => setGuests(n)}
                  >
                    {n} <span>pessoas</span>
                  </button>
                ))}
              </div>
              <div className="quick-guest-input">
                <label className="field">
                  Para quantas pessoas?
                  <input
                    type="number"
                    min={1}
                    max={settings.maxGuests}
                    value={Number.isNaN(guests) ? '' : guests}
                    onChange={(e) => setGuests(e.target.valueAsNumber)}
                  />
                </label>
                <p aria-live="polite">
                  {validGuests ? (
                    <>
                      <strong>{formatVolume(guests * settings.consumptionMl)}</strong>
                      <span>
                        cerca de {Math.floor((guests * settings.consumptionMl) / 200)} copos de 200
                        ml
                      </span>
                    </>
                  ) : (
                    <span>Informe de 1 a {settings.maxGuests} pessoas.</span>
                  )}
                </p>
              </div>
              <button
                className="button"
                disabled={!ready || busy || !validGuests}
                onClick={() => void suggest()}
              >
                {busy ? 'Preparando sugestão…' : 'Sugerir combinação'}
                <ArrowRight size={17} />
              </button>
              <small>
                {units
                  ? 'A nova sugestão substitui a seleção atual.'
                  : 'Sem pedido mínimo. Você decide o que vai na encomenda.'}
              </small>
            </div>
          ) : null}
        </section>
      ) : null}
      {error ? (
        <p className="error error-box" role="alert">
          {error}
        </p>
      ) : null}
      <div className="quick-layout">
        <section aria-label="Escolha seus sucos" className="quick-catalog">
          <div className="quick-selection-intro">
            <h2 ref={catalogHeading} tabIndex={-1}>
              {tab === 'packages'
                ? 'Qual pacote combina com seu encontro?'
                : units
                  ? 'Deixe a seleção com a sua cara.'
                  : 'Monte seu combo personalizado.'}
            </h2>
            <p>
              {tab === 'packages'
                ? 'Confira o volume e os sabores de cada combinação. Depois, é só escolher a unidade para retirada.'
                : notice ||
                  'Combine os sabores e tamanhos que preferir ou use a sugestão como ponto de partida.'}
            </p>
          </div>
          <div className="quick-catalog-toolbar">
            <div className="quick-tabs" aria-label="Tipo de seleção">
              <button
                disabled={!ready || busy}
                aria-pressed={tab === 'packages'}
                onClick={() => setTab('packages')}
              >
                Pacotes prontos
              </button>
              <button
                disabled={!ready || busy}
                aria-pressed={tab === 'flavors'}
                onClick={startCustom}
              >
                Combos personalizados
              </button>
            </div>
            {tab === 'flavors' ? (
              <label className="quick-search">
                <Search size={18} />
                <span className="sr-only">Buscar sabor</span>
                <input
                  type="search"
                  placeholder="Buscar sabor"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
            ) : null}
          </div>
          {tab === 'flavors' ? (
            <>
              <div className="quick-flavors">
                {visible.map((p) => (
                  <FlavorChoice
                    key={p.id}
                    product={p}
                    choices={catalog.skus.filter((s) => s.productId === p.id)}
                    cart={cart}
                    ready={ready}
                    onChange={change}
                  />
                ))}
              </div>
              {!filtered.length ? (
                <p className="quick-empty">Não encontramos esse sabor. Tente outro nome.</p>
              ) : null}
              {!search && catalog.products.length > 6 ? (
                <button className="quick-show-all" aria-expanded={all} onClick={() => setAll(!all)}>
                  {all
                    ? 'Mostrar menos sabores'
                    : `Ver todos os ${catalog.products.length} sabores`}{' '}
                  <ChevronDown size={16} />
                </button>
              ) : null}
              <p className="quick-sugar-note">
                Escolha com ou sem açúcar em cada suco. A equipe confirma a disponibilidade e os
                valores.
              </p>
            </>
          ) : (
            <div className="quick-packages">
              {catalog.packages.map((p) => (
                <article key={p.id} className="quick-package">
                  <div>
                    <h3>
                      {p.guests} <span>pessoas</span>
                    </h3>
                    <span>
                      {formatVolume(orderVolume(p.items, catalog.skus))} · {p.items.length} sabores
                    </span>
                  </div>
                  <details className="quick-package-details">
                    <summary>Ver sabores e quantidades</summary>
                    <ul>
                      {p.items.map((i) => {
                        const sku = catalog.skus.find((s) => s.id === i.skuId);
                        return (
                          <li key={i.skuId}>
                            {i.quantity} ×{' '}
                            {catalog.products.find((x) => x.id === sku?.productId)?.name} ·{' '}
                            {sizeLabel(sku?.volumeMl || 0)}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                  <button
                    className="button small"
                    disabled={!ready || !p.available || busy}
                    onClick={() => {
                      setCart((c) => ({
                        ...c,
                        packageId: p.id,
                        items: p.items.map((i) => ({ ...i })),
                        guests: p.guests,
                      }));
                      setError('');
                      track('package_selected', { packageId: p.id });
                    }}
                  >
                    {cart.packageId === p.id && sameComposition(cart.items, p.items) ? (
                      <>
                        <Check size={16} /> Selecionado
                      </>
                    ) : p.available ? (
                      'Escolher pacote'
                    ) : (
                      'Indisponível'
                    )}
                  </button>
                </article>
              ))}
            </div>
          )}
          {tab === 'packages' ? (
            <div className="quick-custom-option">
              <div>
                <h2>Prefere um combo personalizado?</h2>
                <p>
                  Escolha os sabores e tamanhos do seu jeito. Se precisar, a Mix te ajuda a calcular
                  a quantidade.
                </p>
              </div>
              <button
                className="button outline small"
                disabled={!ready || busy}
                onClick={startCustom}
              >
                Montar meu combo <ArrowRight size={17} />
              </button>
            </div>
          ) : null}
          <div className="quick-conditions">
            <p className="quick-deposit-note">
              <strong>{depositNotice}</strong> A forma de pagamento, Pix ou cartão, é escolhida ao
              finalizar a solicitação.
            </p>
            <p>
              <strong>Retirada nas unidades.</strong>{' '}
              {settings.stores.map((s) => s.name).join(', ')}.
            </p>
            <p>
              Peça com pelo menos 48h de antecedência. Valores, data e horário confirmados pela
              equipe no WhatsApp.
            </p>
          </div>
        </section>
        <aside className="quick-summary" aria-label="Seu pedido">
          <div className="quick-summary-heading">
            <ShoppingBag size={22} />
            <h2>Seu pedido</h2>
          </div>
          {units ? (
            <>
              <CartItems
                items={cart.items}
                catalog={catalog}
                onChange={change}
                onReplace={(previous, next) => {
                  try {
                    setCart({ ...cart, items: replaceLine(cart.items, previous, next) });
                    setError('');
                  } catch (error) {
                    setError((error as Error).message);
                  }
                }}
              />
              <div className="quick-total">
                <span>
                  {units} {units === 1 ? 'embalagem' : 'embalagens'}
                </span>
                <strong>{formatVolume(volume)}</strong>
              </div>
              {target ? (
                <p className="quick-volume-guide">
                  Para {cart.guests} pessoas, a referência é {formatVolume(target)}.
                  {volume < target
                    ? ` Sua seleção está ${formatVolume(target - volume)} abaixo; complemente se quiser.`
                    : ' Ajuste a seleção como preferir.'}
                </p>
              ) : null}
            </>
          ) : (
            <div className="quick-empty-cart">
              <p>A gente te ajuda a começar.</p>
              <span>
                Peça uma sugestão pela quantidade de pessoas ou escolha seus sabores. Sua seleção
                aparece aqui.
              </span>
            </div>
          )}
          {continueButton}
          <small>Depois, é só escolher a retirada e finalizar pelo WhatsApp.</small>
        </aside>
      </div>
      {units ? (
        <div className="quick-mobile-bar">
          <div>
            <strong>{units ? formatVolume(volume) : 'Vamos montar juntos?'}</strong>
            <span>
              {units
                ? `${units} ${units === 1 ? 'embalagem' : 'embalagens'}`
                : 'Comece pela quantidade de pessoas'}
            </span>
          </div>
          {continueButton}
        </div>
      ) : null}
    </>
  );
}
