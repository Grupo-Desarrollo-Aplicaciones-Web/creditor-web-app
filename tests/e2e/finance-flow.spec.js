import { test,expect } from '@playwright/test';

const key='creditor.finance.demo.v1';
async function ready(page,section='overview'){await page.goto('/#/finance/'+section);await expect(page.locator('.f-page-head h1')).toBeVisible();}
async function snapshot(page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)).data,key);}
const balance=data=>data.movements.filter(m=>m.accountId==='account-pen').reduce((s,m)=>s+m.signedCents,0);
test('USD ownership example, contextual help and responsive navigation',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ready(page);
  await page.screenshot({path:'artifacts/finance-overview-desktop.png',fullPage:true});
  await page.getByRole('link',{name:'Third-party funds',exact:true}).click();
  await page.getByRole('button',{name:'USD',exact:true}).click();
  await expect(page.locator('.f-fund-card').filter({hasText:'Andes Studio'})).toContainText('350.00');
  await expect(page.locator('.f-fund-card').filter({hasText:'Marina Sol'})).toContainText('400.00');
  await page.locator('.f-help summary').click();
  await expect(page.locator('.f-help>p')).toBeVisible();
  await page.locator('#language').selectOption('es-419');
  await expect(page.locator('html')).toHaveAttribute('lang','es-419');
  await page.screenshot({path:'artifacts/finance-funds-desktop.png',fullPage:true});
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Abrir navegación'}).click();
  await page.getByRole('link',{name:'Movimientos',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Movimientos');
  await expect(page.locator('.f-mobile-records')).toContainText('250.00');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.screenshot({path:'artifacts/finance-movements-mobile.png',fullPage:true});
  expect(errors).toEqual([]);
});
test('partial payment persists, advances promise and Viewer cannot write',async({page})=>{
  await ready(page,'obligations');
  const row=page.locator('.f-table tbody tr').filter({hasText:'F-DEMO-0042'});
  await row.getByRole('button',{name:'Pay',exact:true}).click();
  await page.locator('#finance-amount').fill('100');
  await page.getByRole('button',{name:'Save in demo',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(row).toContainText('400.00');
  await page.reload();await expect(row).toContainText('400.00');
  await page.getByRole('link',{name:'Payment promises',exact:true}).click();
  await expect(page.locator('.f-promise-card')).toContainText('Partial');
  await page.locator('#demo-role').selectOption('Viewer');
  await expect(page.getByRole('button',{name:'New promise',exact:true})).toBeDisabled();
  await expect(page.locator('.f-role-notice')).toBeVisible();
});
test('invoice creates a linked receivable with computed item total',async({page})=>{
  await ready(page,'invoices');
  await page.getByRole('button',{name:'New invoice',exact:true}).click();
  await page.locator('#finance-direction').selectOption('receivable');
  await page.locator('#finance-partyId').selectOption('party-client');
  await page.locator('#finance-reference').fill('INVOICE-E2E');
  await page.locator('#finance-description').fill('Fictional design invoice');
  await page.locator('#finance-taxAmount').fill('10');
  const fields=page.locator('.f-invoice-row input');await fields.nth(0).fill('Demo design');await fields.nth(1).fill('2');await fields.nth(2).fill('25');
  await expect(page.getByRole('dialog')).toContainText('60.00');
  await page.getByRole('button',{name:'Save in demo',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('.f-table tbody tr').filter({hasText:'INVOICE-E2E'})).toContainText('60.00');
  await page.getByRole('link',{name:'Receivables / payables',exact:true}).click();
  await expect(page.locator('.f-table tbody tr').filter({hasText:'INVOICE-E2E'})).toContainText('Receivable');
});
test('new movement, allocation editor, persistence and role switching',async({page})=>{
  await ready(page,'movements');await page.getByRole('button',{name:'New movement',exact:true}).click();
  await page.locator('#finance-reference').fill('MOVEMENT-E2E');await page.locator('#finance-description').fill('Fictional third party deposit');
  await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
  const row=page.locator('.f-table tbody tr').filter({hasText:'MOVEMENT-E2E'});await expect(row).toContainText('Allocated');
  await row.getByRole('button',{name:'View MOVEMENT-E2E'}).click();await page.getByRole('button',{name:'Edit allocations'}).click();
  await page.locator('.f-allocation-row input').fill('50');await page.getByRole('button',{name:'Save in demo',exact:true}).click();
  await expect(row).toContainText('Unclassified');await page.reload();await expect(row).toContainText('50.00');
  await page.locator('#demo-role').selectOption('Viewer');await expect(page.getByRole('button',{name:'New movement',exact:true})).toBeDisabled();
  await page.locator('#demo-role').selectOption('FinanceAdmin');await expect(page.getByRole('button',{name:'New movement',exact:true})).toBeEnabled();
});
test('CSV preview/import/match does not duplicate a recorded payment',async({page})=>{
  await ready(page,'reconciliation');const before=await snapshot(page);
  await page.getByRole('button',{name:'Preview',exact:true}).click();await page.getByRole('button',{name:'Import lines (2)',exact:true}).click();
  await expect(page.locator('.f-reconcile-row')).toHaveCount(2);
  const first=page.locator('.f-reconcile-row').filter({hasText:'DEMO-PAY-01'});await first.locator('select').selectOption('movement-paper');await first.getByRole('button',{name:'Reconcile',exact:true}).click();
  await expect(first).toContainText('Reconciled');const after=await snapshot(page);expect(after.movements).toHaveLength(before.movements.length);expect(balance(after)).toBe(balance(before));
  await page.getByRole('button',{name:'Preview',exact:true}).click();await page.getByRole('button',{name:'Import lines (2)',exact:true}).click();await expect(page.locator('.f-reconcile-row')).toHaveCount(2);
  const second=page.locator('.f-reconcile-row').filter({hasText:'DEMO-STATEMENT-02'});await second.getByRole('button',{name:'Create if missing'}).click();await page.getByRole('button',{name:'Save in demo',exact:true}).click();
  await expect(second).toContainText('Reconciled');expect(balance(await snapshot(page))).toBe(balance(before)+8000);
});
test('credit generates a rounded schedule and obligations without a disbursement',async({page})=>{
  await ready(page,'credits');const before=await snapshot(page);await page.getByRole('button',{name:'New credit',exact:true}).click();
  await page.locator('#finance-partyId').selectOption('party-marina');await page.locator('#finance-amount').fill('100');await page.locator('#finance-months').fill('3');await page.locator('#finance-rate').fill('24');await page.locator('#finance-description').fill('Credit E2E demo');await page.locator('#finance-reference').fill('CREDIT-E2E');
  await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('.f-credit-card')).toContainText('Credit E2E demo');
  await page.getByText('View schedule and rounding',{exact:true}).click();await expect(page.locator('.f-credit-card tbody tr')).toHaveCount(3);const after=await snapshot(page);expect(balance(after)).toBe(balance(before));expect(after.obligations).toHaveLength(before.obligations.length+3);
});
test('transfer rejects currency mismatch and then preserves total funds',async({page})=>{
  await ready(page,'transfers');const before=await snapshot(page);await page.getByRole('button',{name:'New transfer',exact:true}).click();
  await page.locator('#finance-amount').fill('25');await page.locator('#finance-toId').selectOption('account-usd');await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('alert')).toContainText('same currency');
  await page.locator('#finance-toId').selectOption('account-cash');await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);const after=await snapshot(page);expect(after.movements).toHaveLength(before.movements.length+2);expect(balance(after)).toBe(balance(before)-2500);
});
test('all modules work in Spanish on a narrow screen; invalid route has recovery',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:390,height:844});await ready(page);await page.locator('#language').selectOption('es-419');
  for(const section of ['accounts','movements','funds','projects','obligations','invoices','credits','promises','transfers','reconciliation','guide']){await page.goto('/#/finance/'+section);await expect(page.locator('.f-page-head h1')).toBeVisible();await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
  await page.goto('/#/finance/missing');await expect(page.getByRole('heading',{name:'No encontramos esa página'})).toBeVisible();await page.getByRole('link',{name:'Ir al resumen'}).click();await expect(page.locator('.f-page-head h1')).toHaveText('Resumen');expect(errors).toEqual([]);
});
