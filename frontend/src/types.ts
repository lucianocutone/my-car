export type TipoIntervento = 'gomme' | 'revisione' | 'tagliando' | 'straordinaria';
export type TipoGomme = 'estive' | 'invernali' | '4stagioni';
export type EsitoRevisione = 'regolare' | 'ripetere' | 'sospeso';

export interface ManutenzioneMeta {
  tipo_intervento: TipoIntervento;
  data_intervento: string;
  km: number;
  costo: number;
  data_prossima_scadenza: string;
  km_prossima_scadenza: number;
  veicolo_id: number;
  note: string;
  gomme_tipo: TipoGomme | '';
  gomme_marca_modello: string;
  gomme_inversione_equilibratura: boolean;
  revisione_esito: EsitoRevisione | '';
  tagliando_lavori: string;
  officina: string;
  descrizione_intervento: string;
  ricambi_sostituiti: string;
  ricevuta_url: string;
}

export interface Manutenzione {
  id: number;
  title: { rendered: string };
  meta: ManutenzioneMeta;
}

export interface VeicoloMeta {
  targa: string;
  modello: string;
  anno: number;
  km_attuali: number;
  acquisto_data: string;
  acquisto_prezzo: number;
  acquisto_finanziamento: boolean;
  acquisto_numero_rate: number;
  acquisto_importo_rata: number;
  acquisto_data_prima_rata: string;
}

export interface Veicolo {
  id: number;
  title: { rendered: string };
  meta: VeicoloMeta;
}

export interface AuthSession {
  success: boolean;
  statusCode: number;
  code: string;
  message: string;
  data: {
    token: string;
    id: number;
    email: string;
    nicename: string;
    firstName: string;
    lastName: string;
    displayName: string;
  };
}

export const TIPO_LABELS: Record<TipoIntervento, string> = {
  gomme: 'Cambio gomme',
  revisione: 'Revisione',
  tagliando: 'Tagliando',
  straordinaria: 'Manutenzione straordinaria',
};
