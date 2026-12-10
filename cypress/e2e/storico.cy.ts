import { manutenzione } from '../support/e2e';

const items = () => [
  manutenzione(1, {
    tipo_intervento: 'tagliando',
    data_intervento: '2024-03-01',
    km: 40000,
    costo: 200,
  }),
  manutenzione(2, {
    tipo_intervento: 'gomme',
    data_intervento: '2024-11-10',
    km: 45000,
    costo: 400,
  }),
  manutenzione(3, {
    tipo_intervento: 'revisione',
    data_intervento: '2023-05-05',
    km: 30000,
    costo: 80,
  }),
];

describe('Storico: filtro e cancellazione', () => {
  beforeEach(() => {
    cy.loginAndMock(items());
    cy.get('a[href="/storico"]').filter(':visible').click();
    cy.get('[data-testid=row]').should('have.length', 3);
  });

  it('calcola il totale dei costi', () => {
    cy.get('[data-testid=total-cost]').should('contain', '680');
  });

  it('filtra per tipo e aggiorna il totale', () => {
    cy.get('[data-testid=filter-tipo]').click();
    cy.get('[data-testid=filter-option-gomme]').click();
    cy.get('[data-testid=row]')
      .should('have.length', 1)
      .and('contain', 'Cambio gomme');
    cy.get('[data-testid=total-cost]').should('contain', '400');
  });

  it('elimina un intervento dopo conferma', () => {
    cy.get('[data-testid=delete]').first().click();
    cy.get('[data-testid=confirm-delete]').click();
    cy.wait('@deleteManutenzione')
      .its('request.url')
      .should('match', /manutenzioni\/2\?force=true/);
    cy.get('[data-testid=row]').should('have.length', 2);
    cy.get('[data-testid=total-cost]').should('contain', '280');
  });
});
