# Connected CREDITOR workspace

Use two PowerShell terminals. From the backend repository, start the local API on port 5188.

```powershell
./scripts/Start-IsolatedTreasury.ps1
```

This launcher uses an isolated SQLite file for everyday development. To exercise the real PostgreSQL migrations, use the backend's `scripts/Test-PostgresMigrations.ps1` and PostgreSQL connection instructions.

From the frontend repository, configure and start Vite.

```powershell
if (-not (Test-Path .env.local)) { Copy-Item .env.example .env.local }
npm ci
npm run dev
```

Open http://127.0.0.1:5174. With `VITE_API_BASE_URL=http://127.0.0.1:5188/api/v1`, CREDITOR opens the practice dashboard. Select **Sign in to my business** to create a fictional business or sign in. The authenticated workspace shares the menu, quick actions, balance panel and reports design. The API enforces its roles and business boundary. The bearer token stays in memory, so a full browser reload requires signing in again.

## Domain boundaries

| Module | Role |
| --- | --- |
| `contexts/identity` | Login, business registration, session expiry and access. |
| `contexts/accounts-payable` | Suppliers, credit purchases, payment history, protected documents and CSV. |
| `contexts/treasury` | Parties, accounts, projects, manual movements and ownership allocations. |
| `contexts/reporting` | Account statements for both modes. The connected statement reads Treasury accounts, entries and allocations through the API. |
| `shared` | HTTP transport, date and amount helpers, and shared UI operations. |
| `demo` and `finance` | Existing practice workspace and browser adapter. |

Each connected feature keeps the HTTP contract in its infrastructure adapter, coordinates requests and state in application code, and renders responses in Vue. Amounts sent to the server are major currency units. Display and local demo calculations use integer cents. The API remains the authority for validation, balance and access.

The practice workspace stays available at `/#/finance/overview`, with independent browser data. Loans, reconciliation, linked transfers, invoice workflows and payment promises remain practice-only features. There is no automatic import from browser data and a payable abono does not post a Treasury cash movement.

## Browser verification against the backend

Use a **disposable local API database**. These tests create fictional businesses and records in that database. Start the API with PostgreSQL and migrations enabled if verifying the whole stack, then run:

```powershell
$env:CREDITOR_E2E_API = 'http://127.0.0.1:5188/api/v1'
npm run test:e2e:connected
Remove-Item Env:CREDITOR_E2E_API
```

The suite starts Vite on 5174 to use the API's local CORS configuration. Set CREDITOR_E2E_WEB_PORT and configure a matching API origin to run on another port. It covers a purchase with a partial payment and private receipt, Treasury ownership classification, and a read-only member with tenant separation. The result is written to `artifacts/connected-e2e.xml`. Use `npm run test:e2e` for the separate browser demo regression suite.
