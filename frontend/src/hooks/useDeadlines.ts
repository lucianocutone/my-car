import { useMemo } from 'react';
import { useData } from '../context/DataContext';
import { evaluate } from '../utils/deadlines';
import type { Deadline } from '../utils/deadlines';

export function useDeadlines(): Deadline[] {
  const { manutenzioni, veicolo } = useData();
  const km = veicolo?.meta.km_attuali ?? 0;
  return useMemo(
    () => (['revisione', 'tagliando', 'gomme'] as const).map((t) => evaluate(manutenzioni, t, km)),
    [manutenzioni, km],
  );
}
