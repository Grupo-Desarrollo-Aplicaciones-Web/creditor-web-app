# CREDITOR Web Application

## Financial frontend demo

The current frontend is a Vue/PrimeVue financial workspace with an asynchronous, browser-only fake API. It covers accounts, movements, third-party funds, economic allocations, projects, receivables/payables, invoices, credit installments, payment promises, transfers and CSV reconciliation. English/Spanish guidance explains each function. All starting records are fictional.

Run `npm ci` and `npm run dev`, then open **http://127.0.0.1:5174/#/finance/overview**. Read the [complete feature guide, API contract, integrity rules and authorship record](docs/FINANCIAL_DEMO.md).

There is no bank connection, real payment processing, backend implementation or publication in this increment. Simulated roles and readable browser storage are intended for fictional data only. Earlier TB1 source and tests are retained as historical material; its storage key is not overwritten.

## Previous TB1 increment

First local frontend for TB1: accounts payable for small businesses. Scope: US-004 (obligations), US-005 (credit purchase), US-006 (payment) and US-007 (payment history).

This repository uses GitFlow with `main`, `develop` and topic features. No remote repository or deployment is configured.

## Execution mode

TB1 uses an explicitly identified local demonstration adapter. Seed data belongs to a fictional business. Browser storage is not a remote service, authentication or multiuser persistence. The HTTP contract is prepared separately for future ASP.NET Core integration.

## Local verification

See [local review](docs/LOCAL_REVIEW.md) for setup, contracts, verified scenarios and demo limitations. GitFlow conventions are in [CONTRIBUTING](CONTRIBUTING.md).

The [local authorship record](docs/AUTHORSHIP_ALLOCATION.md) documents the requested allocation of shared planning credit, the technical work performed by Miguel and the original commit backups.

