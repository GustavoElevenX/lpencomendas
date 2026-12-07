'use client';
import { useState } from 'react';
import type { Line, PublicSku } from '@/lib/types';
import { availableVolumes, sugarChoices } from '@/lib/sugar';

export function useSugarSelection(skus: PublicSku[], defaultVolume: number) {
  const volumes = availableVolumes(skus);
  const [chosenVolume, setVolume] = useState(
    volumes.includes(defaultVolume) ? defaultVolume : volumes[0],
  );
  const [sugar, setSugar] = useState<NonNullable<Line['sugar']> | ''>('');
  const volume = volumes.includes(chosenVolume) ? chosenVolume : volumes[0];
  const choices = sugarChoices(skus, volume);
  const selected = choices.find((choice) => choice.sugar === sugar);
  const requestSugar = selected?.sku.sugar === 'unspecified' ? selected.sugar : undefined;
  return { volumes, volume, setVolume, sugar, setSugar, choices, selected, requestSugar };
}
