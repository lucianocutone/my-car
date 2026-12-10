import type { MockVeicolo } from '../support/e2e';

function apriVeicolo(meta?: Partial<MockVeicolo['meta']>) {
  cy.loginAndMock([], meta);
  cy.wait('@getVeicoli');
  cy.contains('a:visible', 'Veicolo').click();
}

/** Data locale YYYY-MM-DD a `giorni` di distanza da oggi. */
function giorniDaOggi(giorni: number): string {
  const d = new Date();
  d.setDate(d.getDate() + giorni);
  const due = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${due(d.getMonth() + 1)}-${due(d.getDate())}`;
}

describe('Acquisto del veicolo', () => {
  it('salva un acquisto con finanziamento e numero di rate', () => {
    apriVeicolo();
    cy.get('[data-testid=acquisto-numero-rate]').should('not.exist');
    cy.get('[data-testid=acquisto-prezzo]').type('15000');
    cy.get('[data-testid=acquisto-finanziamento]').check();
    cy.get('[data-testid=acquisto-numero-rate]').type('48');
    cy.get('[data-testid=acquisto-importo-rata]').type('250.5');
    cy.get('[data-testid=save-vehicle]').click();

    cy.wait('@updateVeicolo').then(({ request }) => {
      expect(request.body.meta.acquisto_prezzo).to.eq(15000);
      expect(request.body.meta.acquisto_finanziamento).to.eq(true);
      expect(request.body.meta.acquisto_numero_rate).to.eq(48);
      expect(request.body.meta.acquisto_importo_rata).to.eq(250.5);
    });
    cy.contains('Veicolo salvato.');
    cy.get('[data-testid=acquisto-numero-rate]').should('have.value', '48');
  });

  it('richiede il numero di rate se il finanziamento è attivo', () => {
    apriVeicolo();
    cy.get('[data-testid=acquisto-finanziamento]').check();
    cy.get('[data-testid=save-vehicle]').click();
    cy.contains('Indicare il numero di rate del finanziamento');
    cy.get('@updateVeicolo.all').should('have.length', 0);
  });

  it('azzera le rate se il finanziamento viene tolto', () => {
    apriVeicolo({
      acquisto_finanziamento: true,
      acquisto_numero_rate: 48,
      acquisto_importo_rata: 250,
      acquisto_data_prima_rata: giorniDaOggi(-45),
    });
    cy.get('[data-testid=acquisto-finanziamento]').uncheck();
    cy.get('[data-testid=rate-rimanenti]').should('not.exist');
    cy.get('[data-testid=save-vehicle]').click();
    cy.wait('@updateVeicolo').its('request.body.meta').should('include', {
      acquisto_numero_rate: 0,
      acquisto_importo_rata: 0,
      acquisto_data_prima_rata: '',
    });
  });

  it('elenca le rate rimanenti con importo residuo', () => {
    // Prima rata 45 giorni fa: due rate sono già scadute, in qualsiasi mese.
    apriVeicolo({
      acquisto_finanziamento: true,
      acquisto_numero_rate: 12,
      acquisto_importo_rata: 50,
      acquisto_data_prima_rata: giorniDaOggi(-45),
    });
    cy.get('[data-testid=rate-riepilogo]').should('contain', '10 di 12');
    cy.get('[data-testid=rate-residuo]').should('contain', '500,00');
    cy.get('[data-testid=rata]').should('have.length', 10);
    cy.get('[data-testid=rata]')
      .first()
      .find('td')
      .first()
      .should('have.text', '3');
  });

  it('segnala il finanziamento concluso', () => {
    apriVeicolo({
      acquisto_finanziamento: true,
      acquisto_numero_rate: 12,
      acquisto_data_prima_rata: '2010-01-31',
    });
    cy.get('[data-testid=rate-riepilogo]').should(
      'contain',
      'Finanziamento concluso',
    );
  });
});
