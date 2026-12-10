# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

My Car tracks car maintenance and deadlines: a React 18 + TypeScript + Vite + MUI 5 SPA (`frontend/`) on top of headless WordPress, extended by a single-file plugin (`backend/wordpress-plugin/my-car-manutenzioni/`). UI text, domain identifiers, comments and docs are in Italian; keep them so. Backend setup (`wp-config.php`, `.htaccess`, CORS origins) is in `README.md`; the full meta-field table and security model are in `ARCHITETTURA.md`.

## Commands

Run everything from `frontend/` (there is no root `package.json`, even though the Cypress specs live in the root `cypress/` folder):

```bash
npm run dev       # port 5173
npm run build     # tsc --noEmit && vite build, output in frontend/my-car (gitignored)
npm run lint      # fails on any warning
npm run format    # Prettier on src/ and ../cypress/
npm run cy:run    # all E2E specs, headless; needs the dev server running
npx cypress run --spec ../cypress/e2e/storico.cy.ts   # single spec
```

There are no unit tests, and no build or test tooling for the PHP plugin.

Cypress mocks every API call with `cy.intercept` on the hard-coded origin `http://localhost:8080`. If `.env` points elsewhere the mocks don't match and tests hit the real backend, so start the server with `VITE_API_BASE_URL=http://localhost:8080 npm run dev`.

If 5173 is already taken, Vite silently moves to another port while Cypress keeps testing whatever is on 5173. In that case pass the real port: `npx cypress run --config baseUrl=http://localhost:<port>`.

## Architecture

**Data flow.** `DataContext` (mounted in `Layout`, so only for authenticated routes) loads all vehicles and all maintenance records at once. Filtering by selected vehicle, type and period, cost totals and deadlines are all computed client-side. There is no cache or optimistic update: components call the `services/` functions directly, then `reload()`.

**Auth.** The session is stored in localStorage (`mycar.session`) as the raw token-endpoint response, so the token is at `session.data.token`. `services/api.ts` (Axios interceptors) sits outside React and signals an expired token or a 401/403 by clearing storage and dispatching the `mycar:unauthorized` window event, which `AuthContext` listens for. Any 403 logs the user out, including plain permission errors. `AuthContext` also sets a timer from the JWT `exp` claim.

**Deadlines.** `utils/deadlines.ts` derives the traffic-light status from the latest record of each type plus the vehicle's `km_attuali`; nothing is stored. The "revisione + 2 years" rule exists in three places: `InterventoDialog`, `deadlines.ts`, and `mycar_after_insert_manutenzione` in the plugin.

**Backend.** The plugin registers the `manutenzioni` and `veicoli` post types, with all domain data in post meta exposed through the standard `/wp/v2` endpoints; there are no custom routes. Writes use POST for both create and update, with `status: 'publish'` (lists only fetch published posts). REST access is restricted to the current author, admins included: lists are filtered, and requests by ID on someone else's post return 404 (not 403, which would log the user out). Sanitizers silently turn invalid enum values and dates into `''`; only `tipo_intervento`, `data_intervento`, negative `km`/`costo`/`acquisto_prezzo`/`acquisto_importo_rata` and financing without `acquisto_numero_rate` are rejected with a 400.

**Adding a maintenance field** means changing, together: `$manutenzioni_meta` in the plugin, `ManutenzioneMeta` in `types.ts`, `EMPTY` and the form in `InterventoDialog.tsx`, the `manutenzione()` factory in `cypress/support/e2e.ts`, and the table in `ARCHITETTURA.md`. New enum values must also be added to the whitelist constants at the top of the plugin.

## Known inconsistencies

Because of these, most Cypress specs currently fail (1 of 15 tests passes), so a red run is not necessarily caused by your change.

- **Base path:** Vite uses `base: '/my-car/'`, but `BrowserRouter` has no `basename` and the Cypress specs visit `/` and `/login`. The dev server returns 404 for `/login`, and reloading a route outside `/my-car/` fails.
- **Token response shape:** the frontend expects `{ success, data: { token, displayName, ... } }`, while the Cypress mocks, the Postman token script, `README.md` and `ARCHITETTURA.md` still describe the flat `{ token, user_email, user_display_name }` response of _JWT Authentication for WP REST API_. A session saved in the old shape crashes the app at startup, in `initialSession()`.

Remove each entry once it is fixed.
