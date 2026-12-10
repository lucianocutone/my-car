# Architettura di My Car

## 1. Architettura di sistema

```mermaid
flowchart LR
    subgraph Client["Browser"]
        R["React + MUI (Vite)"]
        A["Axios + interceptors"]
        R --> A
    end
    subgraph WP["WordPress (Headless)"]
        JWT["JWT Authentication for WP REST API"]
        REST["REST API /wp-json/wp/v2"]
        PLG["Plugin my-car-manutenzioni<br/>CPT, meta, CORS, validazione"]
        JWT --- REST
        REST --- PLG
    end
    DB[("MySQL / MariaDB<br/>wp_posts, wp_postmeta, termini")]
    A -- "HTTPS + Bearer JWT" --> JWT
    A -- "HTTPS + Bearer JWT" --> REST
    PLG --> DB
```

## 2. Flusso di autenticazione JWT

```mermaid
sequenceDiagram
    actor U as Utente
    participant R as React App
    participant W as WordPress REST
    participant D as Database

    U->>R: Inserisce username e password
    R->>W: POST /jwt-auth/v1/token
    W->>D: Verifica credenziali
    W-->>R: 200 { token, user_email, user_display_name }
    R->>R: Salva sessione, legge exp dal JWT, avvia timer di scadenza

    U->>R: Apre dashboard
    R->>W: GET /wp/v2/manutenzioni (Authorization: Bearer token)
    W->>W: Valida firma e scadenza del token
    W->>D: Query (solo post dell'utente)
    W-->>R: 200 JSON + X-WP-TotalPages

    Note over R,W: Token scaduto o non valido
    R->>W: Qualsiasi richiesta protetta
    W-->>R: 401/403
    R->>R: Interceptor: cancella sessione, logout, redirect a /login
```

Il token scaduto viene intercettato anche lato client (claim `exp`): la richiesta non parte e l'utente viene riportato al login.

## 3. Data model

### CPT `manutenzioni` (`show_in_rest`, `rest_base=manutenzioni`)

Titolo generato dal client (`<Tipo> <data>`). Tassonomia gerarchica `tipo_manutenzione`, popolata automaticamente dal meta `tipo_intervento`.

| Meta                             | Tipo    | Validazione                                                       |
| -------------------------------- | ------- | ----------------------------------------------------------------- |
| `tipo_intervento`                | string  | Obbligatorio. `gomme`, `revisione`, `tagliando`, `straordinaria`  |
| `data_intervento`                | string  | Obbligatorio. `YYYY-MM-DD` valida, altrimenti 400                 |
| `km`                             | integer | ≥ 0                                                               |
| `costo`                          | number  | ≥ 0, arrotondato a 2 decimali                                     |
| `data_prossima_scadenza`         | string  | `YYYY-MM-DD` o vuoto. Per `revisione`, se vuoto = intervento + 2 anni (calcolo server) |
| `km_prossima_scadenza`           | integer | ≥ 0 (0 = nessuna scadenza chilometrica)                           |
| `veicolo_id`                     | integer | ID del post `veicoli`                                             |
| `note`                           | string  | `sanitize_textarea_field`                                         |
| `gomme_tipo`                     | string  | `estive`, `invernali`, `4stagioni` (altrimenti vuoto)             |
| `gomme_marca_modello`            | string  | `sanitize_text_field`                                             |
| `gomme_inversione_equilibratura` | boolean | `rest_sanitize_boolean`                                           |
| `revisione_esito`                | string  | `regolare`, `ripetere`, `sospeso`                                 |
| `tagliando_lavori`               | string  | `sanitize_textarea_field`                                         |
| `officina`                       | string  | `sanitize_text_field`                                             |
| `descrizione_intervento`         | string  | `sanitize_textarea_field`                                         |
| `ricambi_sostituiti`             | string  | `sanitize_textarea_field`                                         |
| `ricevuta_url`                   | string  | `esc_url_raw`                                                     |

### CPT `veicoli` (`rest_base=veicoli`)

| Meta                     | Tipo    | Validazione                                                                |
| ------------------------ | ------- | -------------------------------------------------------------------------- |
| `targa`                  | string  | Maiuscola, solo caratteri alfanumerici                                     |
| `modello`                | string  | `sanitize_text_field`                                                      |
| `anno`                   | integer | `absint`                                                                   |
| `km_attuali`             | integer | ≥ 0                                                                        |
| `acquisto_data`          | string  | `YYYY-MM-DD` o vuoto                                                       |
| `acquisto_prezzo`        | number  | ≥ 0 (altrimenti 400), arrotondato a 2 decimali                             |
| `acquisto_finanziamento` | boolean | `rest_sanitize_boolean`                                                    |
| `acquisto_numero_rate`   | integer | ≥ 1 se c'è un finanziamento (altrimenti 400); senza finanziamento torna a 0 |
| `acquisto_importo_rata`  | number  | ≥ 0 (altrimenti 400), 2 decimali; senza finanziamento torna a 0             |
| `acquisto_data_prima_rata` | string | `YYYY-MM-DD` o vuoto; senza finanziamento torna vuoto                       |

Il prezzo di acquisto non rientra nella spesa totale della dashboard, che somma solo i costi degli interventi.

Le rate rimanenti non sono salvate: `src/utils/finanziamento.ts` le calcola dalla data della prima rata, con cadenza mensile e importo costante. Una rata è considerata pagata quando la sua data è passata.

### Logica delle scadenze (frontend, `src/utils/deadlines.ts`)

- Stato **rosso (scaduto)**: data passata o km attuali ≥ km di scadenza.
- Stato **giallo (in scadenza)**: entro 30 giorni o entro 1000 km.
- Stato **verde (ok)** altrimenti; **grigio** se non esiste alcun intervento di quel tipo.
- Per le gomme senza data esplicita: scadenza stagionale al 15/11 (estive → invernali) o 15/04 (invernali → estive).

## 4. Sicurezza

- **CORS**: il filtro core `rest_send_cors_headers` è sostituito da un handler che accetta solo le origini elencate in `MYCAR_ALLOWED_ORIGINS` (`wp-config.php`) o nel filtro `mycar_allowed_origins`; mai `*`. Le preflight `OPTIONS` rispondono 204 con metodi e header (`Authorization`, `Content-Type`) consentiti.
- **Validazione token**: JWT firmato HS256 con `JWT_AUTH_SECRET_KEY`; il plugin JWT lo verifica a ogni richiesta. Le route `manutenzioni`, `veicoli` e `tipo_manutenzione` rispondono 401 se non autenticati. Il client elimina il token su 401/403 e alla scadenza (`exp`).
- **Isolamento dati**: via REST ogni utente, amministratori compresi, accede solo ai propri post: gli elenchi sono filtrati per autore e le richieste per ID su post altrui rispondono 404; `auth_callback` dei meta richiede `edit_posts`.
- **Sanitizzazione**: ogni meta ha `sanitize_callback` (testo, URL, enum a whitelist, date `Y-m-d`, numeri non negativi); `rest_pre_insert_manutenzioni` rifiuta con 400 tipi, date e valori negativi non validi.
- **Storage del token**: `localStorage` (necessario per sopravvivere al refresh). Rischio XSS mitigato dall'escaping di React e dall'assenza di HTML iniettato; in produzione usare HTTPS e una CSP restrittiva. Il token è breve (`JWT_AUTH_EXPIRE` consigliato).
- I CPT sono `public => false`: non hanno URL pubblici.

## 5. Struttura del repository

```text
my-car/
├── README.md
├── ARCHITETTURA.md
├── backend/
│   └── wordpress-plugin/
│       └── my-car-manutenzioni/
│           └── my-car-manutenzioni.php
├── frontend/
│   ├── .env.example
│   ├── .eslintrc.json
│   ├── .prettierrc
│   ├── cypress.config.ts
│   ├── package.json
│   ├── vite.config.ts
│   └── src/
│       ├── main.tsx / App.tsx / types.ts
│       ├── components/   (Layout, InterventoDialog, ProtectedRoute, RateRimanenti)
│       ├── context/      (AuthContext, DataContext)
│       ├── hooks/        (useDeadlines)
│       ├── pages/        (Login, Dashboard, Storico, Veicolo)
│       ├── services/     (api, tokenStorage, authService, maintenanceService, vehicleService)
│       └── utils/        (dates, deadlines, finanziamento)
├── cypress/
│   ├── e2e/              (login, intervento, storico, veicolo)
│   └── support/e2e.ts
├── postman/
│   ├── my-car.postman_collection.json
│   └── my-car.postman_environment.json
└── docs/prompt.md
```
