export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export function shift(date, days) { const d = new Date(date + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
export function monthDate(date, offset) {
  const d = new Date(date + 'T12:00:00Z');
  const day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + offset);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d.toISOString().slice(0, 10);
}
export function createFinanceSeed(date = today()) {
  const move = (id, accountId, signedCents, days, kind, reference, description, allocations, partyId = 'party-company') => ({ id, accountId, signedCents, bookedOn: shift(date, days), kind, reference, description, partyId, allocations, source: 'demo', createdBy: 'Demo operator', createdAt: date + 'T12:00:00Z', reversedBy: null, reversalOf: null, transferId: null });
  const line = (ownerId, projectId, cents) => ({ ownerId, projectId, responsibleId: 'party-self', cents });
  return {
    businessId: 'creditor-demo-workspace',
    parties: [
      { id: 'party-self', name: 'Alex Rivera · DEMO', type: 'person' },
      { id: 'party-company', name: 'Andes Studio · DEMO', type: 'company' },
      { id: 'party-client', name: 'North Collective · DEMO', type: 'company' },
      { id: 'party-supplier', name: 'Paper House · DEMO', type: 'company' },
      { id: 'party-marina', name: 'Marina Sol · DEMO', type: 'person' },
    ],
    projects: [
      { id: 'project-event', name: 'Summit / DEMO', ownerId: 'party-company', responsibleId: 'party-self', currency: 'PEN', budgetCents: 500000 },
      { id: 'project-design', name: 'Brand refresh / DEMO', ownerId: 'party-company', responsibleId: 'party-marina', currency: 'PEN', budgetCents: 250000 },
      { id: 'project-personal', name: 'Personal / DEMO', ownerId: 'party-self', responsibleId: 'party-self', currency: 'PEN', budgetCents: 150000 },
    ],
    accounts: [
      { id: 'account-pen', name: 'Operating · Banco Demo', currency: 'PEN', holderId: 'party-self', kind: 'bank', ending: '4201' },
      { id: 'account-usd', name: 'Dollar fund · Banco Demo', currency: 'USD', holderId: 'party-self', kind: 'bank', ending: '8036' },
      { id: 'account-cash', name: 'Petty cash · DEMO', currency: 'PEN', holderId: 'party-company', kind: 'cash', ending: '' },
    ],
    movements: [
      move('movement-opening', 'account-pen', 100000, -15, 'opening', 'DEMO-OPEN', 'Opening personal funds · demo', [line('party-self', 'project-personal', 100000)], 'party-self'),
      move('movement-fund', 'account-pen', 120000, -10, 'thirdParty', 'DEMO-FUND-01', 'Funds for the Summit · demo', [line('party-company', 'project-event', 120000)]),
      move('movement-paper', 'account-pen', -30000, -5, 'expense', 'DEMO-PAY-01', 'Partial payment to Paper House · demo', [line('party-company', 'project-event', 30000)], 'party-supplier'),
      move('movement-client', 'account-pen', 60000, -3, 'collection', 'DEMO-COL-01', 'Partial collection for brand work · demo', [line('party-company', 'project-design', 60000)], 'party-client'),
      { ...move('movement-transfer-out', 'account-pen', -10000, -2, 'transfer', 'DEMO-TR-01', 'Transfer to petty cash · demo', [line('party-self', 'project-personal', 10000)], 'party-self'), transferId: 'transfer-demo' },
      { ...move('movement-transfer-in', 'account-cash', 10000, -2, 'transfer', 'DEMO-TR-01', 'Transfer from operating account · demo', [line('party-self', 'project-personal', 10000)], 'party-self'), transferId: 'transfer-demo' },
      move('movement-unassigned', 'account-pen', 45000, -1, 'unclassified', 'DEMO-REVIEW-01', 'Incoming amount awaiting classification · demo', [], 'party-client'),
      move('movement-usd-in', 'account-usd', 100000, -7, 'thirdParty', 'DEMO-USD-01', 'Shared USD funds · demo', [line('party-company', 'project-event', 60000), line('party-marina', '', 40000)]),
      move('movement-usd-out', 'account-usd', -25000, -2, 'expense', 'DEMO-USD-02', 'Project expense paid for Andes · demo', [line('party-company', 'project-event', 25000)], 'party-supplier'),
    ],
    obligations: [
      { id: 'obligation-paper', direction: 'payable', partyId: 'party-supplier', ownerId: 'party-company', projectId: 'project-event', responsibleId: 'party-self', currency: 'PEN', totalCents: 80000, dueOn: shift(date, 3), description: 'Printing and event material · demo', reference: 'F-DEMO-0042', invoiceId: 'invoice-paper', creditId: null },
      { id: 'obligation-client', direction: 'receivable', partyId: 'party-client', ownerId: 'party-company', projectId: 'project-design', responsibleId: 'party-marina', currency: 'PEN', totalCents: 180000, dueOn: shift(date, 5), description: 'Brand design delivery · demo', reference: 'F-DEMO-0018', invoiceId: 'invoice-client', creditId: null },
      { id: 'obligation-transport', direction: 'payable', partyId: 'party-marina', ownerId: 'party-company', projectId: 'project-event', responsibleId: 'party-self', currency: 'PEN', totalCents: 18000, dueOn: shift(date, -4), description: 'Transport reimbursement · demo', reference: 'DEMO-EXP-08', invoiceId: null, creditId: null },
    ],
    applications: [
      { id: 'application-paper', movementId: 'movement-paper', obligationId: 'obligation-paper', cents: 30000, promiseId: null },
      { id: 'application-client', movementId: 'movement-client', obligationId: 'obligation-client', cents: 60000, promiseId: null },
    ],
    invoices: [
      { id: 'invoice-paper', direction: 'payable', number: 'F-DEMO-0042', issuerId: 'party-supplier', issuedOn: shift(date, -8), obligationId: 'obligation-paper', lines: [{ description: 'Event material · demo', quantity: 1, unitCents: 80000 }], taxCents: 0, totalCents: 80000 },
      { id: 'invoice-client', direction: 'receivable', number: 'F-DEMO-0018', issuerId: 'party-company', issuedOn: shift(date, -6), obligationId: 'obligation-client', lines: [{ description: 'Design work · demo', quantity: 1, unitCents: 180000 }], taxCents: 0, totalCents: 180000 },
    ],
    promises: [
      { id: 'promise-paper', obligationId: 'obligation-paper', cents: 50000, promisedOn: shift(date, 2), note: 'Remaining supplier payment · demo', superseded: false, createdAt: date + 'T12:00:00Z' },
    ],
    credits: [], statements: [],
    audit: [{ id: 'audit-seed', action: 'seed', actor: 'Demo operator', role: 'Owner', at: date + 'T12:00:00Z', reference: 'Fictional starting workspace', details: 'No bank, invoice or payment service is connected.' }],
  };
}
