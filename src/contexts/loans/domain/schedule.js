import { validDate, monthDate } from '../../../shared/domain/dates.js';
import { CURRENCIES } from '../../../shared/domain/amounts.js';

function invalid(code) { const error = new Error(code); error.code = code; throw error; }
function cents(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return invalid('amount');
  const [whole, decimal = ''] = text.split('.');
  const result = Number(whole) * 100 + Number(decimal.padEnd(2, '0'));
  return result > 0 ? result : invalid('amount');
}

// The agreement supplies installment amounts; no amortization formula is inferred.
export function loanRequest(draft) {
  const name = draft.name.trim();
  if (name.length < 2 || name.length > 120) invalid('name');
  if (!CURRENCIES.includes(draft.currency)) invalid('currency');
  const principal = cents(draft.principal);
  if (!Array.isArray(draft.installments) || draft.installments.length < 1 || draft.installments.length > 60) invalid('count');
  if (!validDate(draft.firstDueOn) || !validDate(monthDate(draft.firstDueOn, draft.installments.length - 1))) invalid('date');
  const installments = draft.installments.map(cents);
  if (installments.reduce((sum, amount) => sum + amount, 0) < principal) invalid('total');
  const rate = String(draft.annualRate ?? '').trim();
  if (rate && (!/^\d{1,3}(\.\d{1,2})?$/.test(rate) || Number(rate) > 100)) invalid('rate');
  return { name, currency: draft.currency, principal: principal / 100, firstDueOn: draft.firstDueOn,
    annualRate: rate ? Number(rate) : null, installments: installments.map(amount => amount / 100) };
}
