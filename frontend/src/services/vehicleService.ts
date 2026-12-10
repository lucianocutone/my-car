import api from './api';
import type { Veicolo, VeicoloMeta } from '../types';

const BASE = '/wp-json/wp/v2/veicoli';

export async function listVeicoli(): Promise<Veicolo[]> {
  const res = await api.get<Veicolo[]>(BASE, {
    params: { per_page: 100, status: 'publish', context: 'edit' },
  });
  return res.data;
}

export async function saveVeicolo(meta: VeicoloMeta, id?: number): Promise<Veicolo> {
  const body = { title: `${meta.modello} ${meta.targa}`, status: 'publish', meta };
  const res = id
    ? await api.post<Veicolo>(`${BASE}/${id}`, body)
    : await api.post<Veicolo>(BASE, body);
  return res.data;
}

export async function deleteVeicolo(id: number): Promise<void> {
  await api.delete(`${BASE}/${id}`, { params: { force: true } });
}
