'use client';
import { useState } from 'react';
import { Users, GlassWater } from 'lucide-react';
import { formatVolume } from '@/lib/types';
export function Calculator({ max, consumption }: { max: number; consumption: number }) {
  const [guests, setGuests] = useState(35);
  const valid = Number.isInteger(guests) && guests > 0 && guests <= max;
  return (
    <div className="calculator">
      <div className="quick-choices">
        {[25, 50, 100, 150].map((n) => (
          <button
            key={n}
            className={guests === n ? 'choice selected' : 'choice'}
            onClick={() => setGuests(n)}
          >
            {n} pessoas
          </button>
        ))}
      </div>
      <label className="field">
        Outra quantidade de convidados
        <div className="input-icon">
          <Users size={20} />
          <input
            type="number"
            value={Number.isNaN(guests) ? '' : guests}
            min={1}
            max={max}
            step={1}
            onChange={(e) => setGuests(e.target.valueAsNumber)}
          />
        </div>
      </label>
      <div className="calc-result" aria-live="polite">
        <span>Para esse encontro, sugerimos</span>
        <strong>{valid ? formatVolume(guests * consumption) : '—'}</strong>
        <span>
          <GlassWater size={18} /> {valid ? Math.ceil((guests * consumption) / 200) : '—'} copos de
          200 ml
        </span>
      </div>
      {!valid ? <p className="error">Informe um número inteiro de 1 a {max}.</p> : null}
      <a
        className={`button ${valid ? '' : 'disabled'}`}
        aria-disabled={!valid}
        href={valid ? `/encomenda?guests=${guests}` : '#calculadora'}
      >
        Encontrar meu pacote
      </a>
      <small>Estimativa de {consumption} ml por pessoa. Você pode ajustar tudo.</small>
    </div>
  );
}
