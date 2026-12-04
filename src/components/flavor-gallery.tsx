'use client';
import { useState } from 'react';
import type { PublicCatalog } from '@/lib/types';
import { sizeLabel } from '@/lib/types';
import { Media } from './media';
export function FlavorGallery({ catalog }: { catalog: PublicCatalog }) {
  const [all, setAll] = useState(false);
  const photographed = catalog.products.filter((p) => p.image);
  const otherFlavors = catalog.products.filter((p) => !p.image);
  return (
    <>
      <div className="flavor-grid">
        {photographed.slice(0, all ? undefined : 4).map((p) => (
          <article className="flavor" key={p.id}>
            <Media
              src={p.image}
              alt={`Suco natural de ${p.name}`}
              sizes="(max-width: 900px) 45vw, 25vw"
            />
            <h3>{p.name}</h3>
            <p>
              {catalog.skus
                .filter((s) => s.productId === p.id && s.available)
                .map((s) => sizeLabel(s.volumeMl))
                .filter((v, i, a) => a.indexOf(v) === i)
                .join(' · ') || 'Disponibilidade em atualização'}
            </p>
            <a className="text-link" href={`/encomenda?product=${p.id}`}>
              Escolher sabor
            </a>
          </article>
        ))}
      </div>
      {otherFlavors.length ? (
        <div className="other-flavors">
          <p>Também disponíveis</p>
          <ul>
            {otherFlavors.map((p) => (
              <li key={p.id}>
                <a className="text-link" href={`/encomenda?product=${p.id}`}>
                  {p.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {photographed.length > 4 ? (
        <div className="center">
          <button className="button outline" onClick={() => setAll(!all)}>
            {all ? 'Mostrar menos sabores' : `Conhecer os ${catalog.products.length} sabores`}
          </button>
        </div>
      ) : null}
    </>
  );
}
