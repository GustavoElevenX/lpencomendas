'use client';
import { useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import type { Line, Product, PublicCatalog, PublicSku } from '@/lib/types';
import { sizeLabel, sugarLabel, formatVolume } from '@/lib/types';
import { Media } from './media';
function ProductRow({
  product,
  skus,
  onAdd,
}: {
  product: Product;
  skus: PublicSku[];
  onAdd: (skuId: string, quantity: number) => void;
}) {
  const choices = skus.filter((s) => s.productId === product.id && s.available && s.active);
  const [selected, setSelected] = useState(
    choices.find((s) => s.volumeMl === 5000)?.id || choices[0]?.id || '',
  );
  const [qty, setQty] = useState(1);
  const current = choices.find((s) => s.id === selected);
  const image = current?.image || product.image;
  return (
    <article className={`product-row${image ? '' : ' without-photo'}`}>
      {image ? <Media src={image} alt={`Suco de ${product.name}`} sizes="65px" /> : null}
      <div className="product-row-title">
        <h3>{product.name}</h3>
        <p>
          {choices.length
            ? 'Escolha a embalagem e a variação disponível.'
            : 'Temporariamente indisponível.'}
        </p>
      </div>
      <div className="product-controls">
        <label className="field">
          <span className="sr-only">Embalagem de {product.name}</span>
          <select
            aria-label={`Embalagem de ${product.name}`}
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
            disabled={!choices.length}
          >
            {choices.map((s) => (
              <option value={s.id} key={s.id}>
                {sizeLabel(s.volumeMl)}
                {s.sugar === 'unspecified' ? '' : ` · ${sugarLabel(s.sugar)}`}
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
          onClick={() => onAdd(selected, qty)}
          aria-label={`Adicionar ${product.name} à encomenda`}
        >
          <Plus size={17} />
          <span>Adicionar</span>
        </button>
      </div>
      {current?.sugar === 'unspecified' ? (
        <small className="sugar-note">Açúcar: confirme a opção com a equipe.</small>
      ) : null}
    </article>
  );
}
export function ProductPicker({
  catalog,
  onAdd,
}: {
  catalog: PublicCatalog;
  onAdd: (skuId: string, quantity: number) => void;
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
}: {
  items: Line[];
  catalog: PublicCatalog;
  onChange?: (skuId: string, quantity: number) => void;
}) {
  return (
    <div className="cart-items">
      {items.map((i) => {
        const s = catalog.skus.find((s) => s.id === i.skuId);
        const p = catalog.products.find((p) => p.id === s?.productId);
        return (
          <div className="cart-line" key={i.skuId}>
            <div>
              <strong>{p?.name || 'Produto indisponível'}</strong>
              <span>
                {sizeLabel(s?.volumeMl || 0)}
                {s?.sugar !== 'unspecified' && s ? ` · ${sugarLabel(s.sugar)}` : ''}
              </span>
              {!s?.available ? (
                <small className="error">Indisponível. Remova ou escolha outro sabor.</small>
              ) : null}
            </div>
            {onChange ? (
              <div className="quantity">
                <button
                  aria-label={`Diminuir ${p?.name}`}
                  onClick={() => onChange(i.skuId, i.quantity - 1)}
                >
                  <Minus size={15} />
                </button>
                <span>{i.quantity}</span>
                <button
                  aria-label={`Aumentar ${p?.name}`}
                  disabled={i.quantity >= 10000}
                  onClick={() => onChange(i.skuId, i.quantity + 1)}
                >
                  <Plus size={15} />
                </button>
                <button aria-label={`Remover ${p?.name}`} onClick={() => onChange(i.skuId, 0)}>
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
    </div>
  );
}
