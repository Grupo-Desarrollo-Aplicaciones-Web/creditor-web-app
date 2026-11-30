import { test,expect } from '@playwright/test';

const key='creditor.finance.demo.v1';
// Each browser test chooses its language; first-time merchant visits default to Spanish.
test.beforeEach(async({page})=>{await page.addInitScript(()=>{if(!localStorage.getItem('creditor.locale'))localStorage.setItem('creditor.locale','en-US');});});
async function ready(page,section='overview'){await page.goto('/#/finance/'+section);await expect(page.locator('.f-page-head h1')).toBeVisible();}
async function snapshot(page){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)).data,key);}
const balance=data=>data.movements.filter(m=>m.accountId==='account-pen').reduce((s,m)=>s+m.signedCents,0);
test('USD ownership example, contextual help and responsive navigation',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await ready(page);
  await page.screenshot({path:'artifacts/finance-overview-desktop.png',fullPage:true});
  await page.getByRole('link',{name:'My business',exact:true}).click();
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
  await page.getByRole('link',{name:'Mi dinero',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Entradas y salidas');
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
  await page.locator('.f-more-options summary').click();
  await page.getByRole('link',{name:'Agreed payment dates',exact:true}).click();
  await expect(page.locator('.f-promise-card')).toContainText('Partial');
  await page.locator('#demo-role').selectOption('Viewer');
  await expect(page.getByRole('button',{name:'Agree a payment date',exact:true})).toBeDisabled();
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
  await page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Payments and collections',exact:true}).click();
  await expect(page.locator('.f-table tbody tr').filter({hasText:'INVOICE-E2E'})).toContainText('Receivable');
});
test('new movement, allocation editor, persistence and role switching',async({page})=>{
  await ready(page,'movements');await page.getByRole('button',{name:'Record money in or out',exact:true}).click();
  await page.locator('#finance-amount').fill('100');await page.locator('#finance-description').fill('Fictional third party deposit');
  await page.getByRole('button',{name:'Continue',exact:true}).click();await page.getByRole('button',{name:'Continue',exact:true}).click();
  await page.getByText('Change reference (optional)',{exact:true}).click();await page.locator('#finance-reference').fill('MOVEMENT-E2E');
  await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
  const row=page.locator('.f-table tbody tr').filter({hasText:'MOVEMENT-E2E'});await expect(row).toContainText('Allocated');
  await row.getByRole('button',{name:'View MOVEMENT-E2E'}).click();await page.getByRole('button',{name:'Edit allocations'}).click();
  await page.locator('.f-allocation-row input').fill('50');await page.getByRole('button',{name:'Save in demo',exact:true}).click();
  await expect(row).toContainText('Unclassified');await page.reload();await expect(row).toContainText('50.00');
  await page.locator('#demo-role').selectOption('Viewer');await expect(page.getByRole('button',{name:'Record money in or out',exact:true})).toBeDisabled();
  await page.locator('#demo-role').selectOption('FinanceAdmin');await expect(page.getByRole('button',{name:'Record money in or out',exact:true})).toBeEnabled();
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
  await ready(page,'credits');const before=await snapshot(page);await page.getByRole('button',{name:'Add a loan',exact:true}).click();
  await page.locator('#finance-partyId').selectOption('party-marina');await page.locator('#finance-amount').fill('100');await page.locator('#finance-months').fill('3');await page.locator('#finance-rate').fill('24');await page.locator('#finance-description').fill('Credit E2E demo');await page.locator('#finance-reference').fill('CREDIT-E2E');
  await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.locator('.f-credit-card')).toContainText('Credit E2E demo');
  await page.getByText('View schedule and rounding',{exact:true}).click();await expect(page.locator('.f-credit-card tbody tr')).toHaveCount(3);const after=await snapshot(page);expect(balance(after)).toBe(balance(before));expect(after.obligations).toHaveLength(before.obligations.length+3);
});
test('transfer rejects currency mismatch and then preserves total funds',async({page})=>{
  await ready(page,'transfers');const before=await snapshot(page);await page.getByRole('button',{name:'Move money',exact:true}).click();
  await page.locator('#finance-amount').fill('25');await page.locator('#finance-toId').selectOption('account-usd');await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('alert')).toContainText('same currency');
  await page.locator('#finance-toId').selectOption('account-cash');await page.getByRole('button',{name:'Save in demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);const after=await snapshot(page);expect(after.movements).toHaveLength(before.movements.length+2);expect(balance(after)).toBe(balance(before)-2500);
});
test('all modules work in Spanish on a narrow screen; invalid route has recovery',async({page})=>{
  const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.setViewportSize({width:390,height:844});await ready(page);await page.locator('#language').selectOption('es-419');
  for(const section of ['accounts','movements','funds','projects','obligations','invoices','credits','promises','transfers','reconciliation','guide']){await page.goto('/#/finance/'+section);await expect(page.locator('.f-page-head h1')).toBeVisible();await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
  await page.goto('/#/finance/missing');await expect(page.getByRole('heading',{name:'No encontramos esa página'})).toBeVisible();await page.getByRole('link',{name:'Ir al inicio'}).click();await expect(page.locator('.f-page-head h1')).toHaveText('Inicio');expect(errors).toEqual([]);
});

test('merchant tasks and reports keep every tool reachable and advanced links recover on reload',async({page})=>{
  await ready(page);await page.locator('#language').selectOption('es-419');
  const main=page.getByRole('navigation',{name:'Navegación principal'});
  await expect(main.getByRole('link')).toHaveCount(5);
  await expect(main.getByRole('link',{name:'Inicio',exact:true})).toHaveAttribute('aria-current','page');
  await expect(page.locator('.f-extra-info>summary')).toContainText('Ver saldos por cuenta');
  await expect(page.getByRole('heading',{name:'Evolución del saldo'})).not.toBeVisible();
  await page.locator('.f-extra-info>summary').click();
  await expect(page.getByRole('heading',{name:'Evolución del saldo'})).toBeVisible();
  await main.getByRole('link',{name:'Mi dinero',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Entradas y salidas');
  const options=page.getByRole('navigation',{name:'Opciones de Mi dinero'});
  await options.getByRole('link',{name:'Mis cuentas',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Mis cuentas');
  await options.getByRole('link',{name:'Entradas y salidas',exact:true}).click();
  await expect(options.getByRole('link',{name:'Pasar dinero entre cuentas',exact:true})).not.toBeVisible();
  await options.locator('summary').click();
  await options.getByRole('link',{name:'Pasar dinero entre cuentas',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Pasar dinero entre cuentas');
  await expect(main.getByRole('link',{name:'Mi dinero',exact:true})).toHaveAttribute('aria-current','page');
  await page.reload();
  await expect(page.locator('.f-more-options')).toHaveAttribute('open','');
  await expect(options.getByRole('link',{name:'Pasar dinero entre cuentas',exact:true})).toHaveAttribute('aria-current','page');
  await options.getByRole('link',{name:'Revisar con mi banco',exact:true}).click();
  await expect(page.getByRole('button',{name:'Previsualizar',exact:true})).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Abrir navegación'}).click();
  await expect(main.getByRole('link')).toHaveCount(5);
  await main.getByRole('link',{name:'Cobros y pagos',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Cobros y pagos');
  await expect(page.locator('#finance-menu')).toHaveAttribute('aria-expanded','false');
  await page.getByRole('navigation',{name:'Opciones de Cobros y pagos'}).locator('summary').click();
  await page.getByRole('link',{name:'Préstamos y cuotas',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Préstamos y cuotas');
  await page.getByRole('button',{name:'Abrir navegación'}).click();
  await main.getByRole('link',{name:'Mi negocio',exact:true}).click();
  await page.getByRole('link',{name:'Trabajos y eventos',exact:true}).click();
  await expect(page.locator('.f-page-head h1')).toHaveText('Trabajos y eventos');
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('new visitors start in Spanish and a saved language choice survives reload',async({browser})=>{
  const context=await browser.newContext();
  try {
    const page=await context.newPage();await page.goto('http://127.0.0.1:5194/#/finance/overview');
    await expect(page.locator('html')).toHaveAttribute('lang','es-419');
    await expect(page.locator('.f-page-head h1')).toHaveText('Inicio');
    await page.locator('#language').selectOption('en-US');await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang','en-US');
    await expect(page.locator('.f-page-head h1')).toHaveText('Home');
  } finally {await context.close();}
});
