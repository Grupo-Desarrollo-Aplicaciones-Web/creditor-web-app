import { CURRENCIES } from '../../../shared/domain/amounts.js';
import { businessToday as today, validDate } from '../../../shared/domain/dates.js';

export const UNALLOCATED = '__unallocated__';
export class ReportError extends Error {
  constructor(code) { super(code); this.code = code; }
}
const sum = values => values.reduce((total,value) => {
  const next = total + value;
  if (!Number.isSafeInteger(next)) throw new ReportError('range');
  return next;
},0);

// A movement may allocate several lines to the same person (different jobs).
// Aggregate all their lines, once, and retain the original cash direction.
export function scopedAmount(movement, ownerId = '') {
  if (!ownerId) return movement.signedCents;
  const assigned = sum(movement.allocations.map(line=>line.cents));
  const amount = ownerId === UNALLOCATED
    ? Math.abs(movement.signedCents) - assigned
    : sum(movement.allocations.filter(line=>line.ownerId===ownerId).map(line=>line.cents));
  return Math.sign(movement.signedCents) * amount;
}

export function ownerName(data, ownerId, english = false) {
  if (!ownerId) return english ? 'All money' : 'Todo el dinero';
  if (ownerId===UNALLOCATED) return english ? 'Not yet separated' : 'Dinero por separar';
  return data.parties.find(p=>p.id===ownerId)?.name || ownerId;
}

export function buildStatement(data, filters, asOf = today()) {
  const {currency,accountId='',ownerId='',from,to} = filters;
  if (!CURRENCIES.includes(currency)) throw new ReportError('currency');
  if (!validDate(from)||!validDate(to)||from>to) throw new ReportError('period');
  if (to>asOf) throw new ReportError('future');
  const account = accountId ? data.accounts.find(a=>a.id===accountId) : null;
  if (accountId&&!account) throw new ReportError('account');
  if (account&&account.currency!==currency) throw new ReportError('accountCurrency');
  if (ownerId&&ownerId!==UNALLOCATED&&!data.parties.some(p=>p.id===ownerId)) throw new ReportError('owner');
  const accounts = data.accounts.filter(a=>a.currency===currency&&(!accountId||a.id===accountId));
  if (!accounts.length) throw new ReportError('noAccounts');
  const accountIds = new Set(accounts.map(a=>a.id));
  const available = data.movements.map((movement,index)=>({movement,index}))
    .filter(({movement:m})=>accountIds.has(m.accountId)&&m.bookedOn<=to);
  const selected = available.map(({movement:m,index})=>({movement:m,index,amount:scopedAmount(m,ownerId)})).filter(row=>row.amount!==0);
  const openingCents = sum(selected.filter(({movement:m})=>m.bookedOn<from).map(row=>row.amount));
  const within = selected.filter(({movement:m})=>m.bookedOn>=from)
    .sort((a,b)=>a.movement.bookedOn.localeCompare(b.movement.bookedOn)
      || String(a.movement.createdAt||'').localeCompare(String(b.movement.createdAt||'')) || a.index-b.index);
  let balance = openingCents;
  const rows = within.map(({movement:m,amount})=>{
    balance = sum([balance,amount]);
    return {
      id:m.id, bookedOn:m.bookedOn, accountId:m.accountId,
      accountName:data.accounts.find(a=>a.id===m.accountId).name,
      reference:m.reference, description:m.description, kind:m.kind,
      totalSignedCents:m.signedCents, signedCents:amount,
      inflowCents:Math.max(0,amount), outflowCents:Math.max(0,-amount), balanceCents:balance,
      unallocatedCents:Math.abs(m.signedCents)-sum(m.allocations.map(a=>a.cents)),
    };
  });
  const inflowCents = sum(rows.map(row=>row.inflowCents));
  const outflowCents = sum(rows.map(row=>row.outflowCents));
  return {
    filters:{currency,accountId,ownerId,from,to}, accounts:accounts.map(a=>({id:a.id,name:a.name})),
    openingCents,inflowCents,outflowCents,closingCents:balance,rows,
    unallocatedClosingCents:sum(available.map(({movement:m})=>scopedAmount(m,UNALLOCATED))),
    coverage:accounts.map(a=>{
      const entries=available.filter(({movement:m})=>m.accountId===a.id).map(({movement:m})=>m);
      return {accountId:a.id,accountName:a.name,firstRecordedOn:entries.map(m=>m.bookedOn).sort()[0]||null,hasOpening:entries.some(m=>m.kind==='opening')};
    }),
  };
}

const decimal = cents => {
  if (!Number.isSafeInteger(cents)) throw new ReportError('range');
  const absolute=Math.abs(cents);
  return {numeric:(cents<0?'-':'')+Math.floor(absolute/100)+'.'+String(absolute%100).padStart(2,'0')};
};
function cell(value) {
  // Numeric cells are produced only from integer cents. Do not turn negative
  // amounts into apostrophe-prefixed text as the old export did.
  if (value&&typeof value==='object'&&'numeric' in value) return value.numeric;
  let text=String(value??'');
  if (/^[\u0000-\u0020]*[=+\-@]/.test(text)||/^[\t\r\n]/.test(text)) text="'"+text;
  return '"'+text.replaceAll('"','""')+'"';
}
export const encodeCsv = rows => '\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n');

export function statementCsv(data, statement, english = false, connected = false) {
  const f=statement.filters;
  const scope=f.accountId?statement.accounts[0].name:(english?'All accounts in this currency':'Todas las cuentas en esta moneda');
  const owner=ownerName(data,f.ownerId,english);
  const common=[f.from,f.to,f.currency,scope,owner];
  const rows=[['tipo_fila','desde','hasta','moneda','cuenta_del_informe','dinero_de','fecha','cuenta','referencia','descripcion','naturaleza','total_movimiento','importe_del_estado','abono','cargo','saldo']];
  const notePrefix = connected ? '' : 'DEMO: ';
  rows.push(['saldo_inicial',...common,f.from,scope,'',notePrefix + (english?'opening from available earlier records; not an official bank statement. Missing prior history starts at zero. Current owner allocations are used.':'saldo inicial de registros anteriores disponibles; no es un estado oficial de banco. Se parte de cero antes del primer registro. Se usa el reparto actual de dueños.'),'', '',decimal(0),decimal(0),decimal(0),decimal(statement.openingCents)]);
  statement.rows.forEach(r=>rows.push(['movimiento',...common,r.bookedOn,r.accountName,r.reference,r.description,r.kind,decimal(r.totalSignedCents),decimal(r.signedCents),decimal(r.inflowCents),decimal(r.outflowCents),decimal(r.balanceCents)]));
  rows.push(['saldo_final',...common,f.to,scope,'',english?'Closing balance':'Saldo al cierre','', '',decimal(0),decimal(0),decimal(0),decimal(statement.closingCents)]);
  return encodeCsv(rows);
}

export function movementsCsv(data, movements, ownerId = '', english = false) {
  const rows=[['date','account','currency','reference','description','owner_scope','total_movement_amount','amount','unallocated_in_movement']];
  for(const m of movements) {
    const account=data.accounts.find(a=>a.id===m.accountId);
    const amount=scopedAmount(m,ownerId);
    if (!amount) continue;
    rows.push([m.bookedOn,account.name,account.currency,m.reference,m.description,ownerName(data,ownerId,english),decimal(m.signedCents),decimal(amount),decimal(Math.abs(m.signedCents)-sum(m.allocations.map(a=>a.cents)))]);
  }
  return encodeCsv(rows);
}
