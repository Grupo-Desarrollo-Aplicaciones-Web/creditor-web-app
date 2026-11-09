import {describe,it,expect} from 'vitest';
import {createFinanceSeed} from '../../src/demo/infrastructure/seed.js';
import {buildStatement,scopedAmount,statementCsv,movementsCsv,UNALLOCATED} from '../../src/contexts/reporting/domain/statements.js';
const date='2030-11-02';
const filters={currency:'PEN',accountId:'account-pen',ownerId:'',from:'2030-10-01',to:date};
const report=(data,overrides={})=>buildStatement(data,{...filters,...overrides},date);
function parseCsv(csv){
  const lines=csv.replace(/^\uFEFF/,'').split('\r\n');
  const parse=line=>{const cells=[];let value='',quoted=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'){if(quoted&&line[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}else if(c===','&&!quoted){cells.push(value);value='';}else value+=c;}cells.push(value);return cells;};
  const headers=parse(lines.shift());return lines.map(line=>Object.fromEntries(parse(line).map((value,i)=>[headers[i],value])));
}

describe('cash statements from available demo records',()=>{
  it('reconciles opening, credits, debits, each running balance and closing exactly',()=>{
    const s=report(createFinanceSeed(date));
    expect([s.openingCents,s.inflowCents,s.outflowCents,s.closingCents]).toEqual([0,325000,40000,285000]);
    expect(s.rows.map(r=>r.balanceCents)).toEqual([100000,220000,190000,250000,240000,285000]);
    expect(s.closingCents).toBe(s.openingCents+s.inflowCents-s.outflowCents);
  });
  it('includes both boundary days and carries earlier records into opening',()=>{
    const s=report(createFinanceSeed(date),{from:'2030-10-28',to:'2030-10-31'});
    expect([s.openingCents,s.inflowCents,s.outflowCents,s.closingCents]).toEqual([220000,60000,40000,240000]);
    expect(s.rows.map(r=>r.reference)).toEqual(['DEMO-PAY-01','DEMO-COL-01','DEMO-TR-01']);
  });
  it('counts only the selected owner’s USD share, rather than the whole deposit',()=>{
    const data=createFinanceSeed(date),s=report(data,{currency:'USD',accountId:'account-usd',ownerId:'party-company'});
    expect([s.inflowCents,s.outflowCents,s.closingCents]).toEqual([60000,25000,35000]);
    expect(s.rows[0]).toMatchObject({totalSignedCents:100000,signedCents:60000,balanceCents:60000});
    const marina=report(data,{currency:'USD',accountId:'account-usd',ownerId:'party-marina'});
    expect(marina.closingCents).toBe(40000);expect(marina.rows).toHaveLength(1);
  });
  it('sums repeated allocations for one owner once across different jobs',()=>{
    const data=createFinanceSeed(date),m=data.movements.find(m=>m.id==='movement-usd-in');
    m.allocations=[{...m.allocations[0],cents:20000},{...m.allocations[0],projectId:'project-design',cents:40000},m.allocations[1]];
    expect(scopedAmount(m,'party-company')).toBe(60000);
    expect(report(data,{currency:'USD',accountId:'account-usd',ownerId:'party-company'}).closingCents).toBe(35000);
  });
  it('owner shares plus unallocated funds reconcile to the full account balance',()=>{
    const data=createFinanceSeed(date),s=report(data);
    const owners=data.parties.reduce((sum,p)=>sum+report(data,{ownerId:p.id}).closingCents,0);
    const pending=report(data,{ownerId:UNALLOCATED});
    expect(pending.closingCents).toBe(45000);expect(pending.rows).toHaveLength(1);
    expect(owners+pending.closingCents).toBe(s.closingCents);
  });
  it('an empty period retains its opening balance without inventing entries',()=>{
    const s=report(createFinanceSeed(date),{currency:'USD',accountId:'account-usd',ownerId:'party-company',from:date,to:date});
    expect(s.rows).toEqual([]);expect([s.openingCents,s.inflowCents,s.outflowCents,s.closingCents]).toEqual([35000,0,0,35000]);
  });
  it('internal transfers cancel when all same-currency accounts are selected',()=>{
    const data=createFinanceSeed(date),all=report(data,{accountId:'',ownerId:'party-self'});
    expect([all.inflowCents,all.outflowCents,all.closingCents]).toEqual([110000,10000,100000]);
    expect(report(data,{accountId:'account-cash',ownerId:'party-self'}).closingCents).toBe(10000);
    expect(all.accounts).toHaveLength(2);expect(all.rows.some(r=>r.accountId==='account-usd')).toBe(false);
  });
  it('keeps a correction and its original entry so past and current balances remain explainable',()=>{
    const data=createFinanceSeed(date),original=data.movements.find(m=>m.id==='movement-usd-out');
    data.movements.push({...structuredClone(original),id:'correction',kind:'reversal',signedCents:25000,bookedOn:date,createdAt:date+'T15:00:00Z',reversalOf:original.id,reference:'REV-DEMO'});
    original.reversedBy='correction';
    expect(report(data,{currency:'USD',accountId:'account-usd',ownerId:'party-company',to:'2030-10-31'}).closingCents).toBe(35000);
    const s=report(data,{currency:'USD',accountId:'account-usd',ownerId:'party-company'});
    expect(s.closingCents).toBe(60000);expect(s.rows.map(r=>r.signedCents)).toEqual([60000,-25000,25000]);
  });
  it('identifies missing opening records and never adds unpaid debts or promises to cash',()=>{
    const data=createFinanceSeed(date),s=report(data,{currency:'USD',accountId:'account-usd'});
    expect(s.coverage[0]).toMatchObject({hasOpening:false,firstRecordedOn:'2030-10-26'});
    data.obligations[0].totalCents=99999999;data.promises[0].cents=99999999;
    expect(report(data,{currency:'USD',accountId:'account-usd'}).closingCents).toBe(75000);
  });
  it('sorts a copy by business date and recording time without changing saved data',()=>{
    const data=createFinanceSeed(date);data.movements.reverse();
    const before=structuredClone(data);const s=report(data);
    expect(s.rows[0].reference).toBe('DEMO-OPEN');expect(s.rows.at(-1).reference).toBe('DEMO-REVIEW-01');
    expect(data).toEqual(before);
  });
  it('rejects invalid periods, future dates, unknown owners and currency mismatches',()=>{
    const data=createFinanceSeed(date),before=structuredClone(data);
    for(const change of [{from:'2030-02-30'},{from:'2030-11-03'},{to:'2030-11-03'},{currency:'EUR'},{accountId:'account-usd'},{ownerId:'other'},{accountId:'other'}])expect(()=>report(data,change)).toThrow();
    expect(data).toEqual(before);
  });
});

describe('statement and movement CSVs',()=>{
  it('exports opening and closing rows, full amount and owner share separately',()=>{
    const data=createFinanceSeed(date),s=report(data,{currency:'USD',accountId:'account-usd',ownerId:'party-company'}),csv=statementCsv(data,s),rows=parseCsv(csv);
    expect(csv.startsWith('\uFEFF')).toBe(true);expect(rows[0]).toMatchObject({tipo_fila:'saldo_inicial',saldo:'0.00'});
    expect(rows[1]).toMatchObject({tipo_fila:'movimiento',total_movimiento:'1000.00',importe_del_estado:'600.00',abono:'600.00',saldo:'600.00'});
    expect(rows[2]).toMatchObject({importe_del_estado:'-250.00',cargo:'250.00',saldo:'350.00'});
    expect(rows.at(-1)).toMatchObject({tipo_fila:'saldo_final',saldo:'350.00',abono:'0.00',cargo:'0.00'});
  });
  it('corrects legacy movements CSV without turning negative money into text',()=>{
    const data=createFinanceSeed(date),moves=data.movements.filter(m=>m.accountId==='account-usd'),rows=parseCsv(movementsCsv(data,moves,'party-company'));
    expect(rows[0]).toMatchObject({total_movement_amount:'1000.00',amount:'600.00'});
    expect(rows[1].amount).toBe('-250.00');expect(rows.reduce((sum,r)=>sum+Number(r.amount),0)).toBe(350);
  });
  it('escapes formula-like text and quoted descriptions while preserving numeric money',()=>{
    const data=createFinanceSeed(date),m=data.movements.find(m=>m.id==='movement-usd-out');m.description='=SUM(1,2)';m.reference='Text "quoted", safely';
    const row=parseCsv(movementsCsv(data,[m],'party-company'))[0];
    expect(row.description).toBe("'=SUM(1,2)");expect(row.reference).toBe('Text "quoted", safely');expect(row.amount).toBe('-250.00');expect(m.description).toBe('=SUM(1,2)');
  });
});
