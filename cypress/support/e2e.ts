const API = 'http://localhost:8080';

export interface MockVeicolo {
  id: number;
  title: { rendered: string };
  meta: {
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
  };
}

export const veicolo: MockVeicolo = {
  id: 1,
  title: { rendered: 'Fiat Panda AB123CD' },
  meta: {
    targa: 'AB123CD',
    modello: 'Fiat Panda',
    anno: 2019,
    km_attuali: 50000,
    acquisto_data: '',
    acquisto_prezzo: 0,
    acquisto_finanziamento: false,
    acquisto_numero_rate: 0,
    acquisto_importo_rata: 0,
    acquisto_data_prima_rata: '',
  },
};

export function fakeJwt(expiresInSeconds = 3600): string {
  const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ exp })}.firma`;
}

export function manutenzione(id: number, meta: Record<string, unknown>) {
  return {
    id,
    title: { rendered: `Intervento ${id}` },
    meta: {
      veicolo_id: 1,
      km: 0,
      costo: 0,
      data_prossima_scadenza: '',
      km_prossima_scadenza: 0,
      note: '',
      gomme_tipo: '',
      gomme_marca_modello: '',
      gomme_inversione_equilibratura: false,
      revisione_esito: '',
      tagliando_lavori: '',
      officina: '',
      descrizione_intervento: '',
      ricambi_sostituiti: '',
      ricevuta_url: '',
      ...meta,
    },
  };
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cypress {
    interface Chainable {
      /** Imposta una sessione valida e mocka veicoli e manutenzioni. */
      loginAndMock(
        items?: ReturnType<typeof manutenzione>[],
        veicoloMeta?: Partial<MockVeicolo['meta']>,
      ): Chainable<void>;
    }
  }
}

Cypress.Commands.add('loginAndMock', (items = [], veicoloMeta = {}) => {
  const store = [...items];
  let nextId = 100;
  let veicoloCorrente = {
    ...veicolo,
    meta: { ...veicolo.meta, ...veicoloMeta },
  };

  cy.intercept('GET', `${API}/wp-json/wp/v2/veicoli*`, req => {
    req.reply([veicoloCorrente]);
  }).as('getVeicoli');
  cy.intercept('POST', `${API}/wp-json/wp/v2/veicoli/*`, req => {
    veicoloCorrente = { ...veicoloCorrente, meta: req.body.meta };
    req.reply(veicoloCorrente);
  }).as('updateVeicolo');
  cy.intercept('GET', `${API}/wp-json/wp/v2/manutenzioni*`, req => {
    req.reply({ body: store, headers: { 'x-wp-totalpages': '1' } });
  }).as('getManutenzioni');
  cy.intercept('POST', `${API}/wp-json/wp/v2/manutenzioni`, req => {
    const created = {
      id: nextId++,
      title: { rendered: req.body.title },
      meta: req.body.meta,
    };
    store.push(created);
    req.reply({ statusCode: 201, body: created });
  }).as('createManutenzione');
  cy.intercept('DELETE', `${API}/wp-json/wp/v2/manutenzioni/*`, req => {
    const id = Number(req.url.split('/').pop()?.split('?')[0]);
    const idx = store.findIndex(m => m.id === id);
    if (idx >= 0) store.splice(idx, 1);
    req.reply({ body: { deleted: true } });
  }).as('deleteManutenzione');

  cy.visit('/', {
    onBeforeLoad(win) {
      win.localStorage.setItem(
        'mycar.session',
        JSON.stringify({
          token: fakeJwt(),
          email: 'test@example.com',
          displayName: 'Tester',
        }),
      );
    },
  });
});
