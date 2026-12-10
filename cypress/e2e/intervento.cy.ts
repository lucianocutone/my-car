import { manutenzione } from '../support/e2e';

describe('Creazione intervento e dashboard', () => {
  it('mostra le scadenze con indicatori di stato', () => {
    cy.loginAndMock([
      manutenzione(1, {
        tipo_intervento: 'revisione',
        data_intervento: '2020-01-10',
        data_prossima_scadenza: '2022-01-10',
        costo: 79,
      }),
    ]);
    cy.wait('@getManutenzioni');
    cy.get('[data-testid=status-revisione]').should('contain', 'Scaduto');
    cy.get('[data-testid=status-tagliando]').should('contain', 'Nessun dato');
  });

  it('crea un tagliando e aggiorna dashboard e costi', () => {
    cy.loginAndMock();
    cy.wait('@getManutenzioni');
    cy.get('[data-testid=status-tagliando]').should('contain', 'Nessun dato');

    cy.get('[data-testid=add-intervento]').click();
    cy.get('[data-testid=field-km]').clear().type('52000');
    cy.get('[data-testid=field-costo]').clear().type('250');
    cy.contains('label', 'Lavori eseguiti')
      .parent()
      .find('textarea')
      .first()
      .type('Cambio olio e filtri');
    cy.contains('label', 'Prossimo tagliando (km)')
      .parent()
      .find('input')
      .clear()
      .type('67000');
    cy.get('[data-testid=save]').click();

    cy.wait('@createManutenzione').then(({ request }) => {
      expect(request.headers.authorization).to.match(/^Bearer /);
      expect(request.body.meta.tipo_intervento).to.eq('tagliando');
      expect(request.body.meta.costo).to.eq(250);
      expect(request.body.meta.km).to.eq(52000);
      expect(request.body.meta.veicolo_id).to.eq(1);
      expect(request.body.status).to.eq('publish');
    });
    cy.wait('@getManutenzioni');
    cy.get('[data-testid=status-tagliando]').should('contain', 'OK');
    cy.get('[data-testid=total-cost]').should('contain', '250');
  });
});
