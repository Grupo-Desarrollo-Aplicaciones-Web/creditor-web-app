import { toCents } from '../../../shared/domain/amounts.js';

export async function loadLedgerStatement(treasury, signal) {
  const [accounts, parties] = await Promise.all([treasury.accounts(signal), treasury.parties(signal)]);
  const movements = [];
  // Load one account at a time to keep concurrent requests bounded.
  for (const account of accounts) {
    for (const entry of await treasury.movements(account.id, signal)) {
      movements.push({
        ...entry,
        signedCents: toCents(entry.signedAmount),
        allocations: entry.allocations.map(line => ({ ...line, cents: toCents(line.amount) })),
      });
    }
  }
  return { accounts, parties, movements };
}
