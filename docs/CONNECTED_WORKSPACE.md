# Connected CREDITOR workspace

Configure the local MySQL database following the backend README. From the backend repository, start the API and frontend together:

```powershell
./scripts/Start-Creditor.ps1
```

The database provider and migrations belong to the backend. MySQL is the primary database; PostgreSQL remains covered by its compatibility tests. The Vue application uses the same versioned HTTP contract for either provider and never connects directly to a database.

To start the frontend separately instead, use its repository:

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
| `contexts/loans` | Agreed principal, optional informational rate and persisted monthly installment schedules. |
| `contexts/treasury` | Parties, accounts, projects, manual movements and ownership allocations. |
| `contexts/reporting` | Account statements for both modes. The connected statement reads Treasury accounts, entries and allocations through the API. |
| `shared` | HTTP transport, date and amount helpers, and shared UI operations. |
| `demo` and `finance` | Existing practice workspace and browser adapter. |

Each connected feature keeps the HTTP contract in its infrastructure adapter, coordinates requests and state in application code, and renders responses in Vue. Amounts sent to the server are major currency units. Display and local demo calculations use integer cents. The API remains the authority for validation, balance and access.

The practice workspace stays available at `/#/finance/overview`, with independent browser data. Reconciliation, linked transfers, invoice workflows, receivables and payment promises remain practice-only features. Connected loans record the agreed monthly amounts and due dates; they do not calculate amortization, record installment payments or create Treasury movements. There is no automatic import from browser data and a payable abono does not post a Treasury cash movement.

## Browser verification against the backend

Use a **disposable local API database**. These tests create fictional businesses and records in that database. Start the API with MySQL (or PostgreSQL for the compatibility run) and migrations enabled, then run:

```powershell
$env:CREDITOR_E2E_API = 'http://127.0.0.1:5188/api/v1'
npm run test:e2e:connected
Remove-Item Env:CREDITOR_E2E_API
```

The suite starts Vite on 5174 to use the API's local CORS configuration. Set CREDITOR_E2E_WEB_PORT and configure a matching API origin to run on another port. It covers two successive abonos with exact balances and a private receipt, matching purchase filters and CSV contents, loan amounts and monthly dates preserved after signing in again, Treasury ownership classification, and a read-only member with tenant separation. The result is written to `artifacts/connected-e2e.xml`. Use `npm run test:e2e` for the separate browser demo regression suite.

## Obligation filters and loan consultation

The supplier, currency, status, text and due-date filters apply to the purchase list, summary balances and downloaded CSV. Edited filters must be applied before downloading. PEN and USD balances remain separate. A selected purchase refreshes its balance and complete payment history after each abono, even when it no longer matches the filter.

Open **Payments and collections → Loans and installments** to register or consult a loan. Copy the installment amounts from the agreement; the optional annual rate is descriptive. Monthly dates retain the original day when possible and use the last valid day in shorter months. Owner and FinanceAdmin can register; Viewer can consult. The next scheduled date is a calendar date, not a statement that earlier installments have been paid.
