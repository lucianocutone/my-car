# My Car

Web app per gestire manutenzione e scadenze di un'autovettura (o di un piccolo parco auto): cambio gomme, revisione, tagliandi e manutenzioni straordinarie, con dashboard a semaforo e storico filtrabile con totale dei costi.

- **Backend**: WordPress headless + plugin custom (`backend/wordpress-plugin/my-car-manutenzioni`) + _JWT Authentication for WP REST API_.
- **Frontend**: React 18, TypeScript, Vite, Material UI 5, Axios.
- **Test**: Cypress (E2E con `cy.intercept`) e collection Postman.

Architettura, diagrammi e data model: [ARCHITETTURA.md](ARCHITETTURA.md).

## Prerequisiti

- Node.js ≥ 18 e npm
- WordPress ≥ 6.0 con PHP ≥ 7.4, MySQL/MariaDB e Apache (per `.htaccess`)
- Plugin [JWT Authentication for WP REST API](https://wordpress.org/plugins/jwt-authentication-for-wp-rest-api/)

## 1. Backend WordPress

1. Installare WordPress e abilitare i permalink "Nome articolo" (Impostazioni → Permalink).
2. Installare e attivare il plugin _JWT Authentication for WP REST API_.
3. In `wp-config.php`, prima di `/* That's all, stop editing! */`:

   ```php
   define( 'JWT_AUTH_SECRET_KEY', 'una-stringa-casuale-lunga-e-segreta' );
   define( 'JWT_AUTH_CORS_ENABLE', false ); // il CORS è gestito dal plugin my-car
   define( 'MYCAR_ALLOWED_ORIGINS', 'http://localhost:5173' ); // più origini separate da virgola
   ```

4. In `.htaccess`, prima del blocco `# BEGIN WordPress`, per far arrivare l'header `Authorization` a PHP:

   ```apache
   RewriteEngine on
   RewriteCond %{HTTP:Authorization} ^(.*)
   RewriteRule ^(.*) - [E=HTTP_AUTHORIZATION:%1]
   SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
   ```

5. Copiare la cartella `backend/wordpress-plugin/my-car-manutenzioni` in `wp-content/plugins/` e attivare **My Car - Manutenzioni** dalla bacheca.
6. Creare un utente con ruolo almeno _Autore_ (serve `edit_posts`): sarà l'utente dell'app.

Con WordPress in locale su `http://localhost:8080` il frontend funziona senza altre modifiche.

## 2. Frontend

```bash
cd frontend
npm install
cp .env.example .env      # imposta VITE_API_BASE_URL (URL di WordPress, senza slash finale)
npm run dev               # http://localhost:5173
```

Altri comandi: `npm run build`, `npm run preview`.

### Lint e formattazione

```bash
npm run lint      # ESLint (0 warning ammessi)
npm run format    # Prettier su src/ e cypress/
```

### Test E2E (Cypress)

Con il dev server attivo (`npm run dev`), da `frontend/`:

```bash
npm run cy:run    # headless
npm run cy:open   # interfaccia interattiva
```

I test (`cypress/e2e`) mockano tutte le API WordPress con `cy.intercept()`: non serve il backend. Suite: `login.cy.ts`, `intervento.cy.ts` (creazione + dashboard), `storico.cy.ts` (filtro e cancellazione).

## 3. Postman

1. Postman → **Import** → selezionare `postman/my-car.postman_collection.json` (e opzionalmente `postman/my-car.postman_environment.json`).
2. Impostare `base_url` e, nella richiesta **Auth → Ottieni token JWT**, le credenziali dell'utente.
3. Eseguire **Ottieni token JWT**: lo script nella tab _Tests_ salva il token in `jwt_token`.
4. Eseguire le richieste di **Veicoli** e **Manutenzioni** (le variabili `veicolo_id` e `manutenzione_id` sono valorizzate automaticamente dalle richieste di creazione).

## Uso dell'app

1. Accedere con le credenziali WordPress.
2. In **Veicolo** registrare targa, modello, anno e chilometraggio (aggiornabile in qualsiasi momento) e, se si vuole, i dati di acquisto: data, prezzo ed eventuale finanziamento (numero di rate, importo mensile e data della prima rata, da cui l'app ricava le rate rimanenti).
3. Dalla **Dashboard** aggiungere interventi; i semafori mostrano revisione, tagliando e gomme (verde ok, giallo entro 30 giorni/1000 km, rosso scaduto).
4. In **Storico** filtrare per tipo e periodo, modificare o eliminare interventi e vedere il totale dei costi.
