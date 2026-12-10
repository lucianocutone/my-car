import { fakeJwt } from '../support/e2e';

const API = 'http://localhost:8080';

describe('Login', () => {
  it('reindirizza al login se non autenticato', () => {
    cy.visit('/');
    cy.location('pathname').should('eq', '/login');
  });

  it('mostra un errore con credenziali errate', () => {
    cy.intercept('POST', `${API}/wp-json/jwt-auth/v1/token`, {
      statusCode: 403,
      body: { code: 'incorrect_password', message: 'Password errata.' },
    }).as('token');
    cy.visit('/login');
    cy.get('[data-testid=username]').type('mario');
    cy.get('[data-testid=password]').type('sbagliata');
    cy.get('[data-testid=login-submit]').click();
    cy.wait('@token');
    cy.contains('Password errata.').should('be.visible');
    cy.location('pathname').should('eq', '/login');
  });

  it('effettua login, salva il token e invia Authorization sulle chiamate protette', () => {
    const token = fakeJwt();
    cy.intercept('POST', `${API}/wp-json/jwt-auth/v1/token`, {
      body: {
        token,
        user_email: 'mario@example.com',
        user_display_name: 'Mario',
      },
    }).as('token');
    cy.intercept('GET', `${API}/wp-json/wp/v2/veicoli*`, []).as('veicoli');
    cy.intercept('GET', `${API}/wp-json/wp/v2/manutenzioni*`, []).as(
      'manutenzioni',
    );

    cy.visit('/login');
    cy.get('[data-testid=username]').type('mario');
    cy.get('[data-testid=password]').type('segreta');
    cy.get('[data-testid=login-submit]').click();

    cy.wait('@token')
      .its('request.body')
      .should('deep.equal', { username: 'mario', password: 'segreta' });
    cy.wait('@veicoli')
      .its('request.headers.authorization')
      .should('eq', `Bearer ${token}`);
    cy.location('pathname').should('eq', '/');
  });

  it('esegue il logout e torna al login', () => {
    cy.loginAndMock();
    cy.get('[data-testid=logout]').click();
    cy.location('pathname').should('eq', '/login');
    cy.window()
      .its('localStorage')
      .invoke('getItem', 'mycar.session')
      .should('be.null');
  });

  it('forza il logout su risposta 401', () => {
    cy.intercept('GET', `${API}/wp-json/wp/v2/veicoli*`, {
      statusCode: 401,
      body: {},
    });
    cy.intercept('GET', `${API}/wp-json/wp/v2/manutenzioni*`, {
      statusCode: 401,
      body: {},
    });
    cy.visit('/', {
      onBeforeLoad(win) {
        win.localStorage.setItem(
          'mycar.session',
          JSON.stringify({
            token: fakeJwt(),
            email: 'a@b.it',
            displayName: 'Tester',
          }),
        );
      },
    });
    cy.location('pathname').should('eq', '/login');
    cy.contains('Sessione scaduta').should('be.visible');
  });
});
