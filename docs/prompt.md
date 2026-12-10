# Ruolo

Agisci come un Senior Full-Stack Developer e Software Architect esperto in architetture Headless (WordPress REST API) e Frontend moderno (React + Material UI).

# Obiettivo del Progetto

Sviluppare una Web App completa per la gestione della manutenzione e delle scadenze di un'autovettura (o di un piccolo parco auto personale). L'utente deve poter registrare, visualizzare, modificare ed eliminare (CRUD) interventi e scadenze, oltre a monitorare lo stato generale del veicolo tramite una dashboard intuitiva.

# Funzionalità Principali

1. **Autenticazione:** Login tramite credenziali WordPress con gestione del token JWT (salvataggio sicuro, interceptor per le chiamate API, logout, gestione scadenza token).
2. **Gestione Veicolo:** Scheda veicolo (Targa, Modello, Anno, Chilometraggio attuale aggiornabile).
3. **Registrazione Interventi e Scadenze:**
   - **Cambio Gomme:** Data, chilometraggio, tipo (estive, invernali, 4 stagioni), marca/modello pneumatici, inversione/equilibratura, costo, note.
   - **Revisione Ministeriale:** Data esecuzione, chilometraggio, esito, costo, calcolo automatico data prossima revisione (+2 anni).
   - **Tagliando Programmato:** Data, chilometraggio, elenco lavori (es. cambio olio, filtri), officina, costo, promemoria prossimo tagliando (per km o data).
   - **Manutenzione Straordinaria:** Data, chilometraggio, descrizione guasto/intervento, ricambi sostituiti, costo, allegato ricevuta (opzionale).
4. **Dashboard e Storico:**
   - Riepilogo prossime scadenze (revisione, tagliando, cambio gomme stagionale) con indicatori visivi di stato (es. verde = ok, giallo = in scadenza, rosso = scaduto).
   - Timeline o tabella filtrabile dello storico interventi con calcolo dei costi totali.

# Stack Tecnologico e Vincoli Architetturali

## Backend (WordPress Headless)

- **Core:** WordPress configurato come Headless CMS.
- **Autenticazione:** Plugin _JWT Authentication for WP REST API_ (endpoint `/wp-json/jwt-auth/v1/token`).
- **Struttura Dati:** Creazione di un Custom Post Type (CPT) chiamato `manutenzioni` esposto alle REST API (`show_in_rest => true`).
- **Custom Fields:** Utilizzo di campi meta registrati tramite `register_post_meta` per salvare tutti i dettagli specifici (`tipo_intervento`, `data_intervento`, `km`, `costo`, `data_prossima_scadenza`, `note`, ecc.).
- **Output richiesto per il BE:** Codice PHP completo (pronto come plugin custom) per registrare CPT, tassonomie (es. `tipo_manutenzione`), meta fields esposti in REST API e configurazione CORS necessaria.

## Frontend (React)

- **Framework/Libreria:** React (Vite + TypeScript o JavaScript moderno ES6+).
- **UI Library:** Material UI (MUI v5/v6) utilizzando componenti standard (`DataGrid` o `Table`, `Card`, `Dialog`, `TextField`, `DatePicker`, `Chip`, `Alert`, `AppBar`, `Drawer`). Design responsive (mobile-first).
- **HTTP Client:** Axios con istanza configurata e interceptors per iniettare l'header `Authorization: Bearer <token>` e gestire errori 401/403.
- **Code Quality:** File di configurazione `.eslintrc.json` e `.prettierrc` configurati per mantenere il codice pulito e coerente con gli standard React.

## Testing & API Documentation

- **E2E Testing (Cypress):** Scrittura di almeno 3 test suite E2E in Cypress (Login, Creazione intervento con verifica dashboard, Filtro/Cancellazione dallo storico) usando `cy.intercept()` per mockare o testare le API.
- **API Testing (Postman):** File JSON valido (esportabile/importabile direttamente in Postman v2.1) contenente la Collection con variabili d'ambiente (`base_url`, `jwt_token`), richiesta `POST` per il token (con script nella tab _Tests_ per salvare automaticamente il token) e richieste CRUD complete sull'endpoint `/wp-json/wp/v2/manutenzioni`.

## Documentazione di Progetto (Obbligatoria)

1. **`README.md` dettagliato:** Deve includere:
   - Panoramica del progetto e prerequisiti (Node.js, PHP/WordPress).
   - Guida step-by-step alla configurazione del Backend WordPress (modifica `wp-config.php` per `JWT_AUTH_SECRET_KEY`, regole `.htaccess` per l'header Authorization, attivazione del plugin custom).
   - Guida all'installazione e avvio del Frontend (`npm install`, configurazione file `.env`, `npm run dev`).
   - Comandi per linting/formatting (`npm run lint`, `npm run format`) ed esecuzione dei test E2E Cypress (headless e UI).
   - Istruzioni per l'importazione della collection Postman.
2. **`ARCHITETTURA.md`:** Deve includere:
   - Diagramma dell'architettura di sistema (in sintassi **Mermaid**) che mostri l'interazione tra Client React, REST API WordPress e Database.
   - Diagramma di sequenza (Mermaid) del flusso di autenticazione JWT e delle chiamate protette.
   - Schema del Data Model (struttura del CPT `manutenzioni`, elenco completo dei custom meta fields con relativi tipi di dato e regole di validazione).
   - Spiegazione delle scelte di sicurezza (gestione CORS, validazione token, sanitizzazione input lato PHP).
   - Struttura ad albero delle directory del repository (`monorepo` o cartelle separate `/backend` e `/frontend`).

# Istruzioni di Esecuzione

Procedi per step logici e ordinati:

1. Fornisci il file `ARCHITETTURA.md`.
2. Fornisci il file `README.md`.
3. Fornisci il codice Backend (Plugin PHP per WordPress).
4. Fornisci la Collection Postman in formato JSON.
5. Fornisci le configurazioni ESLint, Prettier e il codice del Frontend React + MUI.
6. Fornisci i test Cypress.

Assicurati che tutto il codice e la documentazione siano privi di placeholder generici (es. `// inserisci codice qui`) e pronti per essere copiati e utilizzati in produzione.
