import dayjs from 'dayjs';
import type { Manutenzione, TipoIntervento } from '../types';

export type DeadlineStatus = 'ok' | 'warning' | 'expired' | 'unknown';

export interface Deadline {
  tipo: TipoIntervento;
  status: DeadlineStatus;
  dueDate: string | null;
  dueKm: number | null;
  detail: string;
}

export const WARNING_DAYS = 30;
export const WARNING_KM = 1000;

function latest(items: Manutenzione[], tipo: TipoIntervento): Manutenzione | undefined {
  return items
    .filter((m) => m.meta.tipo_intervento === tipo)
    .sort((a, b) => b.meta.data_intervento.localeCompare(a.meta.data_intervento))[0];
}

// Cambio stagionale (obbligo catene/invernali 15/11 - 15/04): da estive a invernali entro il 15/11, viceversa entro il 15/04.
function seasonalTyreDate(gommeTipo: string, from: dayjs.Dayjs): string | null {
  if (gommeTipo === '4stagioni') return null;
  const month = gommeTipo === 'estive' ? 10 : 3;
  let due = dayjs(new Date(from.year(), month, 15));
  if (due.isBefore(from, 'day')) due = due.add(1, 'year');
  return due.format('YYYY-MM-DD');
}

export function evaluate(
  items: Manutenzione[],
  tipo: TipoIntervento,
  currentKm: number,
  today = dayjs(),
): Deadline {
  const last = latest(items, tipo);
  if (!last) {
    return {
      tipo,
      status: 'unknown',
      dueDate: null,
      dueKm: null,
      detail: 'Nessun intervento registrato',
    };
  }
  const { meta } = last;
  let dueDate: string | null = meta.data_prossima_scadenza || null;
  if (!dueDate && tipo === 'revisione') {
    dueDate = dayjs(meta.data_intervento).add(2, 'year').format('YYYY-MM-DD');
  }
  if (!dueDate && tipo === 'gomme') {
    dueDate = seasonalTyreDate(meta.gomme_tipo, dayjs(meta.data_intervento));
  }
  const dueKm = meta.km_prossima_scadenza > 0 ? meta.km_prossima_scadenza : null;

  if (!dueDate && dueKm === null) {
    return { tipo, status: 'unknown', dueDate, dueKm, detail: 'Nessuna scadenza impostata' };
  }

  let status: DeadlineStatus = 'ok';
  const parts: string[] = [];
  if (dueDate) {
    const days = dayjs(dueDate).startOf('day').diff(today.startOf('day'), 'day');
    if (days < 0) status = 'expired';
    else if (days <= WARNING_DAYS) status = 'warning';
    parts.push(
      days < 0 ? `scaduto da ${-days} giorni` : days === 0 ? 'scade oggi' : `tra ${days} giorni`,
    );
  }
  if (dueKm !== null) {
    const remaining = dueKm - currentKm;
    if (remaining <= 0) status = 'expired';
    else if (remaining <= WARNING_KM && status === 'ok') status = 'warning';
    parts.push(remaining <= 0 ? `superati ${-remaining} km` : `tra ${remaining} km`);
  }
  return { tipo, status, dueDate, dueKm, detail: parts.join(' · ') };
}
