import dayjs from 'dayjs';
import type { VeicoloMeta } from '../types';

export const MAX_RATE = 360;

export interface Rata {
  numero: number;
  data: string;
}

/**
 * Rate mensili non ancora scadute, a partire dalla data della prima rata.
 * Quella che scade oggi è considerata ancora da pagare. Restituisce null se i
 * dati non bastano per il calcolo.
 */
export function rateRimanenti(meta: VeicoloMeta, today = dayjs()): Rata[] | null {
  const totale = meta.acquisto_numero_rate;
  const prima = dayjs(meta.acquisto_data_prima_rata);
  if (!meta.acquisto_finanziamento || !meta.acquisto_data_prima_rata || !prima.isValid()) {
    return null;
  }
  if (!Number.isInteger(totale) || totale < 1 || totale > MAX_RATE) return null;

  const oggi = today.startOf('day');
  // Ogni data parte dalla prima rata: così il 31 diventa 28/02 ma poi torna 31/03.
  return Array.from({ length: totale }, (_, i) => ({ numero: i + 1, data: prima.add(i, 'month') }))
    .filter((r) => !r.data.isBefore(oggi))
    .map((r) => ({ numero: r.numero, data: r.data.format('YYYY-MM-DD') }));
}
