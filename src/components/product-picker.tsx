'use client';
import { useRef, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { Line, Product, PublicCatalog, PublicSku } from '@/lib/types';
import { sizeLabel, sugarLabel, formatVolume } from '@/lib/types';
import { Media } from './media';
import { lineKey } from '@/lib/recommendation';
import { useSugarSelection } from './use-sugar-selection';
import { sugarChoices } from '@/lib/sugar';
import { SugarChoice } from './sugar-choice';
function ProductRow({
  product,
  skus,
  onAdd,
}: {
  product: Product;
  skus: PublicSku[];
  onAdd: (skuId: string, quantity: number, sugar?: Line['sugar']) => void;
}) {
  const selection = useSugarSelection(
    skus.filter((s) => s.productId === product.id),
    5000,
  );
  const [qty, setQty] = useState(1);
  const current = selection.selected?.sku;
  const image = current?.image || product.image;
  return (
    <article className={`product-row${image ? '' : ' without-photo'}`}>
      {image ? <Media src={image} alt={`Suco de ${product.name}`} sizes="65px" /> : null}
      <div className="product-row-title">
        <h3>{product.name}</h3>
        <p>
          {selection.volumes.length
            ? 'Escolha o tamanho e a opção de açúcar.'
            : 'Temporariamente indisponível.'}
        </p>
      </div>
      <div className="product-controls">
        <label className="field">
          <span className="sr-only">Embalagem de {product.name}</span>
          <select
            aria-label={`Embalagem de ${product.name}`}
            value={selection.volume ?? ''}
            onChange={(e) => selection.setVolume(Number(e.target.value))}
            disabled={!selection.volumes.length}
          >
            {selection.volumes.map((volume) => (
              <option value={volume} key={volume}>
                {sizeLabel(volume)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="sr-only">Açúcar de {product.name}</span>
          <select
            aria-label={`Açúcar de ${product.name}`}
            value={selection.selected?.sugar || ''}
            disabled={!selection.choices.length}
            onChange={(e) => selection.setSugar(e.target.value as NonNullable<Line['sugar']>)}
          >
            <option value="">Com ou sem açúcar?</option>
            {selection.choices.map((choice) => (
              <option key={choice.sugar} value={choice.sugar}>
                {sugarLabel(choice.sugar)}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="sr-only">Quantidade de {product.name}</span>
          <input
            aria-label={`Quantidade de ${product.name}`}
            type="number"
            min={1}
            max={10000}
            step={1}
            value={Number.isNaN(qty) ? '' : qty}
            onChange={(e) => setQty(e.target.valueAsNumber)}
          />
        </label>
        <button
          className="button small"
          disabled={!current || !Number.isInteger(qty) || qty < 1 || qty > 10000}
          onClick={() => current && onAdd(current.id, qty, selection.requestSugar)}
          aria-label={`Adicionar ${product.name} à encomenda`}
        >
          <Plus size={17} />
          <span>Adicionar</span>
        </button>
      </div>
      {current?.sugar === 'unspecified' ? (
        <small className="sugar-note">
          A equipe confirma a disponibilidade e o valor da opção escolhida.
        </small>
      ) : null}
    </article>
  );
}
export function ProductPicker({
  catalog,
  onAdd,
}: {
  catalog: PublicCatalog;
  onAdd: (skuId: string, quantity: number, sugar?: Line['sugar']) => void;
}) {
  const [search, setSearch] = useState('');
  const filtered = catalog.products.filter((p) =>
    p.name.toLocaleLowerCase('pt-BR').includes(search.toLocaleLowerCase('pt-BR')),
  );
  return (
    <div className="product-picker">
      <label className="field">
        Buscar um sabor
        <input
          type="search"
          placeholder="Ex.: laranja, cupuaçu…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      {filtered.length ? (
        filtered.map((p) => <ProductRow key={p.id} product={p} skus={catalog.skus} onAdd={onAdd} />)
      ) : (
        <p className="empty">Nenhum sabor encontrado. Tente outro nome.</p>
      )}
    </div>
  );
}
export function CartItems({
  items,
  catalog,
  onChange,
  onReplace,
}: {
  items: Line[];
  catalog: PublicCatalog;
  onChange?: (skuId: string, quantity: number, sugar?: Line['sugar']) => void;
  onReplace?: (previous: Line, next: Line) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [announcement, setAnnouncement] = useState('');
  return (
    <div className="cart-items" ref={list}>
      {items.map((i) => {
        const s = catalog.skus.find((s) => s.id === i.skuId);
        const p = catalog.products.find((p) => p.id === s?.productId);
        const effectiveSugar = i.sugar || s?.sugar;
        const itemLabel = `${p?.name}${effectiveSugar && effectiveSugar !== 'unspecified' ? ` ${sugarLabel(effectiveSugar).toLocaleLowerCase('pt-BR')}` : ''}`;
        const choices = s
          ? sugarChoices(
              catalog.skus.filter((sku) => sku.productId === s.productId),
              s.volumeMl,
            )
          : [];
        return (
          <div
            className={`cart-line${onChange ? ' is-editable' : ''}`}
            key={lineKey(i)}
            data-line-key={lineKey(i)}
          >
            <div className="cart-item-info">
              <div className="cart-item-heading">
                <strong>{p?.name || 'Produto indisponível'}</strong>
                {onReplace ? (
                  <span className="cart-item-size">{sizeLabel(s?.volumeMl || 0)}</span>
                ) : null}
              </div>
              {!onReplace ? (
                <span>
                  {sizeLabel(s?.volumeMl || 0)}
                  {s ? ` · ${sugarLabel(i.sugar || s.sugar)}` : ''}
                </span>
              ) : null}
              {onReplace && s ? (
                <SugarChoice
                  label={`Opção de açúcar de ${itemLabel} ${sizeLabel(s.volumeMl)}`}
                  value={effectiveSugar === 'unspecified' ? undefined : effectiveSugar}
                  available={choices.map((choice) => choice.sugar)}
                  onChange={(sugar) => {
                    const choice = choices.find((option) => option.sugar === sugar);
                    if (choice) {
                      const next: Line = {
                        skuId: choice.sku.id,
                        quantity: i.quantity,
                        ...(choice.sku.sugar === 'unspecified' ? { sugar: choice.sugar } : {}),
                      };
                      const merged = items.some(
                        (item) => lineKey(item) !== lineKey(i) && lineKey(item) === lineKey(next),
                      );
                      onReplace(i, next);
                      setAnnouncement(
                        merged
                          ? 'Itens com a mesma opção de açúcar foram agrupados. A quantidade foi somada.'
                          : `Opção de açúcar de ${p?.name} atualizada: ${sugarLabel(sugar)}.`,
                      );
                      requestAnimationFrame(() => {
                        const row = [
                          ...(list.current?.querySelectorAll<HTMLElement>('[data-line-key]') || []),
                        ].find((element) => element.dataset.lineKey === lineKey(next));
                        row
                          ?.querySelector<HTMLInputElement>(`input[type="radio"][value="${sugar}"]`)
                          ?.focus({ preventScroll: true });
                      });
                    }
                  }}
                />
              ) : null}
              {!s?.available ? (
                <small className="error">Indisponível. Remova ou escolha outro sabor.</small>
              ) : null}
            </div>
            {onChange ? (
              <div className="quantity">
                <button
                  aria-label={`Diminuir ${itemLabel}`}
                  onClick={() => onChange(i.skuId, i.quantity - 1, i.sugar)}
                >
                  <Minus size={15} />
                </button>
                <span>{i.quantity}</span>
                <button
                  aria-label={`Aumentar ${itemLabel}`}
                  disabled={i.quantity >= 10000}
                  onClick={() => onChange(i.skuId, i.quantity + 1, i.sugar)}
                >
                  <Plus size={15} />
                </button>
                <button
                  aria-label={`Remover ${itemLabel}`}
                  onClick={() => onChange(i.skuId, 0, i.sugar)}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ) : (
              <span>
                {i.quantity} × {formatVolume(s?.volumeMl || 0)}
              </span>
            )}
          </div>
        );
      })}
      {onReplace ? (
        <span className="sr-only" role="status">
          {announcement}
        </span>
      ) : null}
    </div>
  );
}
