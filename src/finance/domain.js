import { today, monthDate, shift } from './seed.js';

export const MAX_CENTS = 999999999;
export const CURRENCIES = ['PEN', 'USD'];
export class FinanceError extends Error {
  constructor(code, field = '', status = 422) { super(code); this.code = code; this.field = field; this.status = status; }
}
export const clone = value => structuredClone(value);
const fail = (code, field = '', status) => { throw new FinanceError(code, field, status); };
export function cents(value, allowZero = false) {
  const s = String(value ?? '').trim().replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return fail('amount', 'amount');
  const parts = s.split('.'); const n = Number(parts[0]) * 100 + Number((parts[1] || '').padEnd(2, '0'));
  if (!Number.isSafeInteger(n) || n > MAX_CENTS || n < (allowZero ? 0 : 1)) return fail('amount', 'amount');
  return n;
}
export function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < '2000-01-01' || date > '2100-12-31') return false;
  const d = new Date(date + 'T12:00:00Z'); return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === date;
}
const dateRequired = (date, future = true, reference = today()) => { if (!validDate(date) || (!future && date > reference)) fail('date', 'date'); return date; };
const text = (value, field, max = 160) => { const s = String(value ?? '').trim(); if (s.length < 2 || s.length > max || /[\u0000-\u001f]/.test(s)) fail('text', field); return s; };
const find = (data, type, id) => data[type].find(item => item.id === id) || fail('notFound', type, 404);
const sum = values => values.reduce((total, n) => total + n, 0);
export const accountBalance = (data, id) => sum(data.movements.filter(m => m.accountId === id).map(m => m.signedCents));
export const paidAmount = (data, id) => sum(data.applications.filter(a => a.obligationId === id).map(a => a.cents));
export const remaining = (data, obligation) => obligation.totalCents - paidAmount(data, obligation.id);
export const ownerBalance = (data, accountId, ownerId) => sum(data.movements.filter(m => m.accountId === accountId).flatMap(m => m.allocations.filter(a => a.ownerId === ownerId).map(a => Math.sign(m.signedCents) * a.cents)));
export const unassigned = movement => Math.abs(movement.signedCents) - sum(movement.allocations.map(a => a.cents));
export function promiseStatus(data, promise, date = today()) {
  if (promise.superseded) return 'renegotiated';
  const paid = sum(data.applications.filter(a => a.promiseId === promise.id).map(a => a.cents));
  if (paid >= promise.cents) return 'fulfilled';
  if (promise.promisedOn < date) return 'broken';
  return paid > 0 ? 'partial' : 'active';
}
export function obligationStatus(data, obligation, date = today()) {
  return remaining(data, obligation) === 0 ? 'settled' : obligation.dueOn < date ? 'overdue' : paidAmount(data, obligation.id) > 0 ? 'partial' : 'pending';
}
export function loanSchedule(principal, annualRate, count, firstDue) {
  if (!Number.isSafeInteger(principal) || principal <= 0 || principal > MAX_CENTS || !Number.isInteger(count) || count < 1 || count > 60 || count > principal || !Number.isFinite(annualRate) || annualRate < 0 || annualRate > 100 || !validDate(firstDue)) fail('credit');
  const monthly = Math.expm1(Math.log1p(annualRate / 100) / 12);
  const fixed = monthly === 0 ? Math.round(principal / count) : Math.round(principal * monthly / -Math.expm1(-count * Math.log1p(monthly)));
  let balance = principal;
  return Array.from({ length: count }, (_, index) => {
    const interestCents = Math.round(balance * monthly);
    const principalCents = index === count - 1 ? balance : Math.min(balance, Math.max(0, fixed - interestCents));
    balance -= principalCents;
    return { number: index + 1, principalCents, interestCents, totalCents: principalCents + interestCents, dueOn: monthDate(firstDue, index) };
  });
}
function allocation(data, raw, max) {
  const lines = (raw || []).map(a => {
    find(data, 'parties', a.ownerId); find(data, 'parties', a.responsibleId);
    if (a.projectId) find(data, 'projects', a.projectId);
    return { ownerId: a.ownerId, responsibleId: a.responsibleId, projectId: a.projectId || '', cents: cents(a.amount) };
  });
  if (sum(lines.map(a => a.cents)) > max) fail('allocation');
  return lines;
}
function movement(data, raw, context, extra = {}) {
  const account = find(data, 'accounts', raw.accountId);
  const amount = cents(raw.amount); const sign = raw.direction === 'out' ? -1 : raw.direction === 'in' ? 1 : fail('direction');
  find(data, 'parties', raw.partyId);
  const bookedOn = dateRequired(raw.bookedOn, false, context.date);
  const reference = text(raw.reference, 'reference', 80);
  if (data.movements.some(m => m.accountId === account.id && m.reference.toUpperCase() === reference.toUpperCase())) fail('duplicate', 'reference', 409);
  const lines = allocation(data, raw.allocations, amount);
  const kind = ['income','expense','thirdParty','reimbursement','loan','opening','unclassified','collection'].includes(raw.kind) ? raw.kind : 'unclassified';
  if ((['income','thirdParty','opening','collection'].includes(kind) && sign < 0) || (kind === 'expense' && sign > 0)) fail('direction');
  if (kind === 'opening' && data.movements.some(m => m.accountId === account.id)) fail('opening');
  const record = { id: context.id(), accountId: account.id, signedCents: sign * amount, bookedOn, kind, reference, description: text(raw.description, 'description', 200), partyId: raw.partyId, allocations: lines, source: 'manual', createdBy: context.actor, createdAt: context.at, reversedBy: null, reversalOf: null, transferId: null, ...extra };
  data.movements.push(record); return record;
}
function obligation(data, raw, context, extra = {}) {
  if (!['payable','receivable'].includes(raw.direction)) fail('direction');
  for (const id of [raw.partyId, raw.ownerId, raw.responsibleId]) find(data, 'parties', id);
  if (raw.projectId) find(data, 'projects', raw.projectId);
  if (!CURRENCIES.includes(raw.currency)) fail('currency');
  const record = { id: context.id(), direction: raw.direction, partyId: raw.partyId, ownerId: raw.ownerId, responsibleId: raw.responsibleId, projectId: raw.projectId || '', currency: raw.currency, totalCents: cents(raw.amount), dueOn: dateRequired(raw.dueOn), description: text(raw.description, 'description', 200), reference: text(raw.reference, 'reference', 80), invoiceId: null, creditId: null, ...extra };
  if (data.obligations.some(o => o.direction === record.direction && o.partyId === record.partyId && o.reference.toUpperCase() === record.reference.toUpperCase())) fail('duplicate', 'reference', 409);
  data.obligations.push(record); return record;
}
function applyPayment(data, movementRecord, obligationRecord, amount, context, advance = false) {
  if (movementRecord.reversedBy || movementRecord.reversalOf || movementRecord.transferId) fail('application');
  if (find(data, 'accounts', movementRecord.accountId).currency !== obligationRecord.currency) fail('currency');
  if (Math.sign(movementRecord.signedCents) !== (obligationRecord.direction === 'payable' ? -1 : 1)) fail('direction');
  const usedByOwner=data.applications.filter(a=>a.movementId===movementRecord.id&&(a.fundOwnerId||data.obligations.find(o=>o.id===a.obligationId)?.ownerId)===obligationRecord.ownerId).reduce((s,a)=>s+a.cents,0);
  if (movementRecord.partyId !== obligationRecord.partyId || (!advance && movementRecord.allocations.filter(a => a.ownerId === obligationRecord.ownerId).reduce((s,a)=>s+a.cents,0) < amount+usedByOwner)) fail('application');
  const used = sum(data.applications.filter(a => a.movementId === movementRecord.id).map(a => a.cents));
  if (amount > remaining(data, obligationRecord) || amount + used > Math.abs(movementRecord.signedCents)) fail('overpayment');
  const promise = data.promises.find(p => p.obligationId === obligationRecord.id && !p.superseded && !['fulfilled'].includes(promiseStatus(data, p, context.date)));
  const record = { id: context.id(), movementId: movementRecord.id, obligationId: obligationRecord.id, cents: amount, fundOwnerId:advance?movementRecord.allocations[0]?.ownerId:obligationRecord.ownerId, promiseId: promise?.id || null };
  data.applications.push(record); return record;
}
export function executeCommand(original, command, raw, { role = 'Viewer', date = today(), at = new Date().toISOString(), id = () => crypto.randomUUID(), actor = 'Demo operator' } = {}) {
  if (!['Owner','FinanceAdmin'].includes(role)) fail('forbidden', '', 403);
  const data = clone(original); const context = { role, date, at, id, actor }; let result;
  if (command === 'party') {
    result = { id: id(), name: text(raw.name, 'name'), type: raw.type === 'company' ? 'company' : 'person' }; data.parties.push(result);
  } else if (command === 'account') {
    find(data, 'parties', raw.holderId); if (!CURRENCIES.includes(raw.currency)) fail('currency');
    result = { id: id(), name: text(raw.name, 'name'), holderId: raw.holderId, currency: raw.currency, kind: raw.kind === 'cash' ? 'cash' : 'bank', ending: String(raw.ending || '').trim() };
    if (!/^\d{0,4}$/.test(result.ending)) fail('ending'); data.accounts.push(result);
  } else if (command === 'project') {
    find(data, 'parties', raw.ownerId); find(data, 'parties', raw.responsibleId); if (!CURRENCIES.includes(raw.currency)) fail('currency');
    result = { id: id(), name: text(raw.name, 'name'), ownerId: raw.ownerId, responsibleId: raw.responsibleId, currency: raw.currency, budgetCents: cents(raw.amount) }; data.projects.push(result);
  } else if (command === 'movement') result = movement(data, raw, context);
  else if (command === 'allocate') {
    result = find(data, 'movements', raw.id);
    if (result.reversalOf || result.reversedBy || result.transferId || data.applications.some(a => a.movementId === result.id)) fail('locked');
    result.allocations = allocation(data, raw.allocations, Math.abs(result.signedCents));
  } else if (command === 'obligation') result = obligation(data, raw, context);
  else if (command === 'settle') {
    const o = find(data, 'obligations', raw.id); const amount = cents(raw.amount);
    if (amount > remaining(data, o)) fail('overpayment');
    const m = movement(data, { ...raw, partyId: o.partyId, direction: o.direction === 'payable' ? 'out' : 'in', kind: o.creditId ? 'loan' : o.direction === 'payable' ? 'expense' : 'collection', description: raw.description || o.description, allocations: [{ ownerId: raw.ownerId || o.ownerId, projectId: o.projectId, responsibleId: o.responsibleId, amount: raw.amount }] }, context);
    if (find(data, 'accounts', m.accountId).currency !== o.currency) fail('currency');
    if (o.direction === 'receivable' && raw.ownerId && raw.ownerId !== o.ownerId) fail('application');
    result = applyPayment(data, m, o, amount, context, o.direction === 'payable');
    if (o.direction === 'payable' && raw.ownerId && raw.ownerId !== o.ownerId) {
      obligation(data, { direction:'receivable',partyId:o.ownerId,ownerId:raw.ownerId,responsibleId:o.responsibleId,projectId:o.projectId,currency:o.currency,amount:raw.amount,dueOn:shift(date,30),reference:'REIM-'+m.id,description:'Reimbursement / reembolso: '+o.reference },context);
    }
  } else if (command === 'apply') {
    result = applyPayment(data, find(data, 'movements', raw.movementId), find(data, 'obligations', raw.obligationId), cents(raw.amount), context);
  } else if (command === 'invoice') {
    const lines = raw.lines.map(l => ({ description: text(l.description, 'description'), quantity: Number(l.quantity), unitCents: cents(l.unitAmount) }));
    if (!lines.length || lines.length > 20 || lines.some(l => !Number.isInteger(l.quantity) || l.quantity < 1 || l.quantity > 1000)) fail('invoice');
    const totalCents = sum(lines.map(l => l.quantity * l.unitCents)) + cents(raw.taxAmount || '0', true);
    if (totalCents > MAX_CENTS) fail('amount');
    const issuerId = raw.direction === 'payable' ? raw.partyId : raw.ownerId;
    const number = text(raw.reference, 'reference', 80);
    if (data.invoices.some(i => i.issuerId === issuerId && i.number.toUpperCase() === number.toUpperCase())) fail('duplicate', 'reference', 409);
    const issuedOn = dateRequired(raw.issuedOn, false, date); if (raw.dueOn < issuedOn) fail('date');
    const invoiceId = id(); const o = obligation(data, { ...raw, amount: (totalCents / 100).toFixed(2) }, context, { invoiceId });
    result = { id: invoiceId, direction: raw.direction, issuerId, number, issuedOn, obligationId: o.id, lines, taxCents: cents(raw.taxAmount || '0', true), totalCents }; data.invoices.push(result);
  } else if (command === 'promise') {
    const o = find(data, 'obligations', raw.obligationId); const amount = cents(raw.amount);
    if (amount > remaining(data, o)) fail('overpayment');
    if (raw.promisedOn < date) fail('future'); dateRequired(raw.promisedOn);
    const existing = data.promises.find(p => p.obligationId === o.id && !p.superseded && promiseStatus(data, p, date) !== 'fulfilled');
    if (existing && !raw.replaceId) fail('promiseExists', '', 409);
    if (raw.replaceId) { if (existing?.id !== raw.replaceId) fail('stale', '', 409); existing.superseded = true; }
    result = { id: id(), obligationId: o.id, cents: amount, promisedOn: raw.promisedOn, note: text(raw.note, 'note', 200), superseded: false, createdAt: at }; data.promises.push(result);
  } else if (command === 'credit') {
    const principal = cents(raw.amount); const schedule = loanSchedule(principal, Number(raw.rate), Number(raw.months), raw.dueOn);
    if (raw.dueOn < date) fail('future');
    const creditId = id(); result = { id: creditId, name: text(raw.description, 'description'), direction: raw.direction, currency: raw.currency, principalCents: principal, annualRate: Number(raw.rate), schedule, ownerId: raw.ownerId, partyId: raw.partyId, projectId: raw.projectId || '', responsibleId: raw.responsibleId };
    schedule.forEach(s => obligation(data, { ...raw, amount: (s.totalCents / 100).toFixed(2), dueOn: s.dueOn, reference: text(raw.reference, 'reference', 60) + '-' + s.number, description: result.name + ' #' + s.number }, context, { creditId }));
    data.credits.push(result);
  } else if (command === 'transfer') {
    const from = find(data, 'accounts', raw.fromId); const to = find(data, 'accounts', raw.toId);
    if (from.id === to.id || from.currency !== to.currency) fail('transfer');
    const transferId = id(); const args = { ...raw, partyId: to.holderId, kind: 'unclassified', allocations: [{ ownerId: raw.ownerId, projectId: raw.projectId, responsibleId: raw.responsibleId, amount: raw.amount }] };
    movement(data, { ...args, accountId: from.id, direction: 'out' }, context, { kind: 'transfer', transferId });
    result = movement(data, { ...args, accountId: to.id, direction: 'in' }, context, { kind: 'transfer', transferId });
  } else if (command === 'reverse') {
    const m = find(data, 'movements', raw.id);
    if (m.reversedBy || m.reversalOf || m.transferId || data.applications.some(a => a.movementId === m.id) || data.statements.some(s => s.matchedMovementId === m.id)) fail('locked');
    const reason = text(raw.reason, 'reason', 200); const newId = id(); m.reversedBy = newId;
    result = { ...clone(m), id: newId, reference: 'REV-' + newId, signedCents: -m.signedCents, kind: 'reversal', reversalOf: m.id, reversedBy: null, description: reason, createdAt: at, createdBy: actor }; data.movements.push(result);
  } else if (command === 'import') {
    const account = find(data, 'accounts', raw.accountId); if (!Array.isArray(raw.rows) || raw.rows.length < 1 || raw.rows.length > 200) fail('csv');
    result = { id: id(), added: 0, duplicates: 0 };
    for (const row of raw.rows) {
      const previous=data.statements.find(s=>s.accountId===account.id&&(s.fingerprint===row.fingerprint||s.reference.toUpperCase()===String(row.reference).toUpperCase()));
      if(previous){if(previous.signedCents!==row.signedCents)fail('duplicate','reference',409);result.duplicates++;continue;}
      dateRequired(row.bookedOn, false, date); if (!Number.isSafeInteger(row.signedCents) || !row.signedCents || Math.abs(row.signedCents) > MAX_CENTS) fail('csv');
      if(typeof row.fingerprint!=='string'||row.fingerprint.length>800)fail('csv');
      data.statements.push({ id: id(), accountId: account.id, bookedOn: row.bookedOn, signedCents: row.signedCents, reference: text(row.reference, 'reference', 80), description: text(row.description, 'description', 200), fingerprint: row.fingerprint, matchedMovementId: null }); result.added++;
    }
  } else if (command === 'reconcile') {
    const s = find(data, 'statements', raw.id); const m = find(data, 'movements', raw.movementId);
    if (s.matchedMovementId || m.reversalOf || m.reversedBy || s.accountId !== m.accountId || s.signedCents !== m.signedCents || data.statements.some(l => l.matchedMovementId === m.id)) fail('reconcile');
    s.matchedMovementId = m.id; result = s;
  } else if (command === 'statementMovement') {
    const s = find(data, 'statements', raw.id); if (s.matchedMovementId) fail('reconcile');
    result = movement(data, { accountId: s.accountId, amount: (Math.abs(s.signedCents) / 100).toFixed(2), direction: s.signedCents > 0 ? 'in' : 'out', reference: s.reference, description: s.description, bookedOn: s.bookedOn, partyId: raw.partyId, kind: 'unclassified', allocations: [] }, context, { source: 'csv' }); s.matchedMovementId = result.id;
  } else fail('notFound', '', 404);
  for (const a of data.accounts) {
    if (accountBalance(data, a.id) < 0) fail('insufficient');
    if (accountBalance(data, a.id) > MAX_CENTS) fail('amount');
    for (const p of data.parties) if (ownerBalance(data, a.id, p.id) < 0) fail('ownerFunds');
  }
  data.audit.unshift({ id: id(), action: command, actor, role, at, reference: result.id, details: JSON.stringify(raw).slice(0, 4000) });
  if (!validateFinanceData(data)) fail('corrupt');
  return { data, result };
}

export function validateFinanceData(data) {
  try {
    const types = ['parties','projects','accounts','movements','obligations','applications','invoices','promises','credits','statements','audit'];
    if (data?.businessId !== 'creditor-demo-workspace' || types.some(t => !Array.isArray(data[t]) || data[t].length > 3000)) return false;
    for (const type of types) if (data[type].some(x => !x || typeof x.id !== 'string' || x.id.length > 120) || new Set(data[type].map(x => x.id)).size !== data[type].length) return false;
    const has = (type, id) => data[type].some(x => x.id === id);
    const money = n => Number.isSafeInteger(n) && n > 0 && n <= MAX_CENTS;
    if (data.parties.some(p => typeof p.name !== 'string' || p.name.length > 160 || !['company','person'].includes(p.type))) return false;
    if (data.projects.some(p => typeof p.name!=='string'||!has('parties', p.ownerId) || !has('parties', p.responsibleId) || !CURRENCIES.includes(p.currency) || !money(p.budgetCents))) return false;
    if (data.accounts.some(a => typeof a.name!=='string'||!/^\d{0,4}$/.test(a.ending)||!has('parties', a.holderId) || !CURRENCIES.includes(a.currency) || !['bank','cash'].includes(a.kind))) return false;
    if (data.movements.some(m => !has('accounts', m.accountId) || !has('parties', m.partyId) || !money(Math.abs(m.signedCents)) || !validDate(m.bookedOn) || !Array.isArray(m.allocations) || typeof m.reference !== 'string' || typeof m.description !== 'string' || m.allocations.some(a => !has('parties', a.ownerId) || !has('parties', a.responsibleId) || (a.projectId && !has('projects', a.projectId)) || !money(a.cents)) || unassigned(m) < 0)) return false;
    if (data.obligations.some(o => !has('parties', o.partyId) || !has('parties', o.ownerId) || !has('parties', o.responsibleId) || (o.projectId && !has('projects', o.projectId)) || !money(o.totalCents) || !validDate(o.dueOn) || !CURRENCIES.includes(o.currency) || !['payable','receivable'].includes(o.direction) || remaining(data, o) < 0)) return false;
    if (data.applications.some(a => { const o = data.obligations.find(x => x.id === a.obligationId); const m = data.movements.find(x => x.id === a.movementId); return !o || !m || !money(a.cents) || (a.promiseId && !data.promises.some(p=>p.id===a.promiseId&&p.obligationId===o.id)) || m.reversedBy || m.reversalOf || m.transferId || m.partyId!==o.partyId || Math.sign(m.signedCents) !== (o.direction === 'payable' ? -1 : 1) || data.accounts.find(x => x.id === m.accountId).currency !== o.currency; })) return false;
    if (data.movements.some(m => sum(data.applications.filter(a => a.movementId === m.id).map(a => a.cents)) > Math.abs(m.signedCents))) return false;
    if (data.promises.some(p => !has('obligations', p.obligationId) || !money(p.cents) || !validDate(p.promisedOn))) return false;
    if (data.invoices.some(i => !data.obligations.some(o=>o.id===i.obligationId&&o.invoiceId===i.id&&o.totalCents===i.totalCents) || !has('parties', i.issuerId) || !validDate(i.issuedOn)||!Array.isArray(i.lines)||!i.lines.length||i.lines.some(l=>typeof l.description!=='string'||!Number.isInteger(l.quantity)||l.quantity<1||l.quantity>1000||!money(l.unitCents)) || !money(i.totalCents) || !Number.isSafeInteger(i.taxCents) || i.taxCents < 0 || sum(i.lines.map(l => l.quantity * l.unitCents)) + i.taxCents !== i.totalCents)) return false;
    if (data.credits.some(c=>typeof c.name!=='string'||!money(c.principalCents)||!CURRENCIES.includes(c.currency)||!has('parties',c.ownerId)||!has('parties',c.partyId)||!has('parties',c.responsibleId)||!Array.isArray(c.schedule)||!c.schedule.length||c.schedule.some(s=>!validDate(s.dueOn)||!Number.isSafeInteger(s.principalCents)||s.principalCents<0||!Number.isSafeInteger(s.interestCents)||s.interestCents<0||s.totalCents!==s.principalCents+s.interestCents)||sum(c.schedule.map(s=>s.principalCents))!==c.principalCents)) return false;
    if(data.obligations.some(o=>(o.creditId&&!has('credits',o.creditId))||(o.invoiceId&&!has('invoices',o.invoiceId))))return false;
    for(const m of data.movements){
      for(const p of data.parties){const used=data.applications.filter(a=>a.movementId===m.id&&(a.fundOwnerId||data.obligations.find(o=>o.id===a.obligationId)?.ownerId)===p.id).reduce((s,a)=>s+a.cents,0);if(used>m.allocations.filter(a=>a.ownerId===p.id).reduce((s,a)=>s+a.cents,0))return false;}
      if(!['income','expense','thirdParty','reimbursement','loan','opening','unclassified','collection','transfer','reversal'].includes(m.kind))return false;
      if(m.reversedBy&&!data.movements.some(r=>r.id===m.reversedBy&&r.reversalOf===m.id&&r.signedCents===-m.signedCents&&r.accountId===m.accountId))return false;
      if(m.reversalOf&&!data.movements.some(r=>r.id===m.reversalOf&&r.reversedBy===m.id))return false;
      if(m.transferId){const pair=data.movements.filter(x=>x.transferId===m.transferId);if(pair.length!==2||pair[0].accountId===pair[1].accountId||pair[0].signedCents!==-pair[1].signedCents||data.accounts.find(a=>a.id===pair[0].accountId).currency!==data.accounts.find(a=>a.id===pair[1].accountId).currency||JSON.stringify(pair[0].allocations)!==JSON.stringify(pair[1].allocations))return false;}
    }
    if (data.statements.some(s => !has('accounts', s.accountId) || !money(Math.abs(s.signedCents)) || !validDate(s.bookedOn) || typeof s.fingerprint !== 'string' || (s.matchedMovementId && !data.movements.some(m => m.id === s.matchedMovementId && m.accountId === s.accountId && m.signedCents === s.signedCents)))) return false;
    if (new Set(data.statements.filter(s => s.matchedMovementId).map(s => s.matchedMovementId)).size !== data.statements.filter(s => s.matchedMovementId).length) return false;
    if (data.accounts.some(a => accountBalance(data, a.id) < 0 || accountBalance(data, a.id) > MAX_CENTS || data.parties.some(p => ownerBalance(data, a.id, p.id) < 0))) return false;
    return true;
  } catch { return false; }
}

export function parseStatementCsv(input) {
  if (typeof input !== 'string' || input.length > 100000) fail('csv');
  const table = []; let row = [], cell = '', quoted = false;
  const s = input.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  for (let i = 0; i <= s.length; i++) {
    const char = s[i];
    if (char === '"') { if (quoted && s[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (!quoted && (char === ',' || char === '\n' || char === undefined)) { row.push(cell.trim()); cell = ''; if (char !== ',') { if (row.some(Boolean)) table.push(row); row = []; } }
    else cell += char;
  }
  if (quoted || table.length < 2 || table.length > 201 || table[0].join(',').toLowerCase() !== 'date,description,amount,reference') fail('csv');
  const counts = new Map();
  return table.slice(1).map(cols => {
    if (cols.length !== 4 || !validDate(cols[0])) fail('csv');
    const amount = cols[2]; if (!/^-?\d{1,7}(\.\d{1,2})?$/.test(amount)) fail('csv');
    const signedCents = cents(amount.replace('-', '')) * (amount.startsWith('-') ? -1 : 1);
    const base = JSON.stringify([cols[0], cols[1], signedCents, cols[3]]); const occurrence = (counts.get(base) || 0) + 1; counts.set(base, occurrence);
    return { bookedOn: cols[0], description: text(cols[1], 'description', 200), signedCents, reference: text(cols[3], 'reference', 80), fingerprint: base + ':' + occurrence };
  });
}
