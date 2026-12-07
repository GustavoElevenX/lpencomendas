'use client';
import { useId } from 'react';
import { Check } from 'lucide-react';
import type { Line } from '@/lib/types';
import { sugarLabel } from '@/lib/types';

type Sugar = NonNullable<Line['sugar']>;
export function SugarChoice({
  label,
  value,
  available,
  onChange,
  appearance = 'summary',
}: {
  label: string;
  value?: Sugar;
  available: Sugar[];
  onChange: (value: Sugar) => void;
  appearance?: 'summary' | 'catalog';
}) {
  const name = useId();
  return (
    <fieldset className={`sugar-choice sugar-choice--${appearance}`} aria-label={label}>
      <legend>
        Açúcar{!value && appearance === 'summary' ? <span> · escolha uma opção</span> : null}
      </legend>
      <div className="sugar-choice-options">
        {(['with', 'without'] as const).map((option) => (
          <label
            key={option}
            className="sugar-choice-option"
            title={!available.includes(option) ? 'Indisponível para esta embalagem' : undefined}
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              disabled={!available.includes(option)}
              onChange={() => onChange(option)}
            />
            <span className="sugar-choice-text">
              <Check size={14} aria-hidden="true" />
              {sugarLabel(option)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
