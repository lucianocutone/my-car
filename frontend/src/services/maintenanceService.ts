import api from './api';
import type { Manutenzione, ManutenzioneMeta } from '../types';

const BASE = '/wp-json/wp/v2/manutenzioni';

export type ManutenzioneInput = Partial<ManutenzioneMeta> & { tipo_intervento: string };

export async function listManutenzioni(): Promise<Manutenzione[]> {
  const all: Manutenzione[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const res = await api.get<Manutenzione[]>(BASE, {
      params: { per_page: 100, page, status: 'publish', context: 'edit' },
    });
    all.push(...res.data);
    totalPages = Number(res.headers['x-wp-totalpages'] ?? 1);
    page += 1;
  } while (page <= totalPages);
  return all;
}

export async function saveManutenzione(
  meta: ManutenzioneInput,
  title: string,
  id?: number,
): Promise<Manutenzione> {
  const body = { title, status: 'publish', meta };
  const res = id
    ? await api.post<Manutenzione>(`${BASE}/${id}`, body)
    : await api.post<Manutenzione>(BASE, body);
  return res.data;
}

export async function deleteManutenzione(id: number): Promise<void> {
  await api.delete(`${BASE}/${id}`, { params: { force: true } });
}
