# CREDITOR Web Application

The Vue 3 and PrimeVue application connects to ASP.NET Core for authentication, accounts payable, treasury and agreed loan schedules. For local startup, domain boundaries and integration verification, see [Connected CREDITOR workspace](docs/CONNECTED_WORKSPACE.md).

## Financial frontend demo

The practice workspace uses an asynchronous browser adapter with fictional data. It covers accounts, movements, third-party funds, economic allocations, projects, receivables/payables, invoices, credit installments, payment promises, transfers and CSV reconciliation. English/Spanish guidance explains each function. All starting records are fictional.

Run `npm ci` and `npm run dev`, then open **http://127.0.0.1:5174/#/finance/overview**. Read the [complete feature guide, API contract, integrity rules and authorship record](docs/FINANCIAL_DEMO.md).

The practice workspace simulates recording transactions with fictional data. Simulated roles and readable browser storage are intended for fictional data only. Earlier TB1 fixtures and tests are retained.

## Previous TB1 increment

First local frontend for TB1: accounts payable for small businesses. Scope: US-004 (obligations), US-005 (credit purchase), US-006 (payment) and US-007 (payment history).

This repository uses GitFlow with `main`, `develop` and topic features.

## Execution mode

TB1 uses an explicitly identified local demonstration adapter. Seed data belongs to a fictional business. Browser storage is not a remote service, authentication or multiuser persistence. The connected workspace uses the versioned ASP.NET Core HTTP contracts.

## Local verification

See [local review](docs/LOCAL_REVIEW.md) for setup, contracts, verified scenarios and demo limitations. GitFlow conventions are in [CONTRIBUTING](CONTRIBUTING.md).

The [local authorship record](docs/AUTHORSHIP_ALLOCATION.md) documents the requested allocation of shared planning credit, the technical work performed by Miguel and the original commit backups.
