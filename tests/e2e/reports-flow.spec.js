import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
const key='creditor.finance.demo.v1';
const stored=page=>page.evaluate(key=>localStorage.getItem(key),key);
const snapshot=async page=>JSON.parse(await stored(page)).data;
async function ready(page){await page.goto('/#/finance/reports');await expect(page.locator('.f-page-head h1')).toHaveText('Informes y estados de cuenta');await expect(page.getByTestId('report-closing')).toBeVisible();}
async function usdOwner(page,owner='party-company'){
  await page.locator('#report-currency').selectOption('USD');await page.locator('#report-account').selectOption('account-usd');await page.locator('#report-owner').selectOption(owner);await page.locator('#report-from').fill('2000-01-01');await page.getByRole('button',{name:'Ver estado de cuenta',exact:true}).click();
}
async function csvDownload(page,name){const[d]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name,exact:true}).click()]);return {name:d.suggestedFilename(),text:await readFile(await d.path(),'utf8')};}

test('reports are easy to reach and owner statements reconcile without changing saved data',async({page})=>{
  await page.goto('/#/finance/overview');await expect(page.locator('.f-page-head h1')).toBeVisible();
  await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Informes',exact:true}).click();await expect(page.getByTestId('report-closing')).toContainText('2,850.00');
  const before=await stored(page);await usdOwner(page);
  await expect(page.getByTestId('report-inflow')).toContainText('600.00');await expect(page.getByTestId('report-outflow')).toContainText('250.00');await expect(page.getByTestId('report-closing')).toContainText('350.00');
  const row=page.locator('.f-report-table tbody tr').filter({hasText:'DEMO-USD-01'});await expect(row).toContainText('1,000.00');await expect(row).toContainText('600.00');
  const file=await csvDownload(page,'Descargar CSV');expect(file.name).toMatch(/^creditor-estado-USD-account-usd-party-company-/);expect(file.text).toContain('1000.00,600.00,600.00,0.00,600.00');expect(file.text).toContain('-250.00,-250.00,0.00,250.00,350.00');expect(file.text).not.toContain("'-250.00");
  await page.locator('#demo-role').selectOption('Viewer');await expect(page.getByRole('button',{name:'Descargar CSV',exact:true})).toBeEnabled();expect(await stored(page)).toBe(before);
});

test('changing filters blocks stale downloads and invalid periods explain what to fix',async({page})=>{
  await ready(page);const before=await stored(page);await page.locator('#report-from').fill('2000-01-01');await page.locator('#report-to').fill('2000-01-01');
  await expect(page.getByRole('button',{name:'Descargar CSV',exact:true})).toBeDisabled();await expect(page.locator('.f-report-pending')).toBeVisible();
  await page.locator('#report-from').fill('2000-01-02');await page.getByRole('button',{name:'Ver estado de cuenta',exact:true}).click();await expect(page.getByRole('alert')).toContainText('Desde debe ser anterior');await expect(page.getByRole('button',{name:'Imprimir o guardar PDF',exact:true})).toBeDisabled();expect(await stored(page)).toBe(before);
});

test('other owners, unallocated money and a day without movements keep the correct balance',async({page})=>{
  await ready(page);await usdOwner(page,'party-marina');await expect(page.getByTestId('report-closing')).toContainText('400.00');await expect(page.getByTestId('report-outflow')).toContainText('0.00');
  const last=await page.locator('#report-to').inputValue();await page.locator('#report-from').fill(last);await page.getByRole('button',{name:'Ver estado de cuenta',exact:true}).click();await expect(page.getByTestId('report-opening')).toContainText('400.00');await expect(page.locator('.f-report-table')).toContainText('No hay movimientos en este periodo');
  await page.locator('#report-currency').selectOption('PEN');await page.locator('#report-account').selectOption('');await page.locator('#report-owner').selectOption('__unallocated__');await page.locator('#report-from').fill('2000-01-01');await page.getByRole('button',{name:'Ver estado de cuenta',exact:true}).click();await expect(page.getByTestId('report-closing')).toContainText('450.00');
  await page.locator('#report-owner').selectOption('');await page.getByRole('button',{name:'Ver estado de cuenta',exact:true}).click();await expect(page.getByTestId('report-closing')).toContainText('2,950.00');
  await page.locator('#report-currency').selectOption('USD');await expect(page.locator('#report-account')).toHaveValue('');await page.getByRole('button',{name:'Ver estado de cuenta',exact:true}).click();await expect(page.getByTestId('report-closing')).toContainText('750.00');
});

test('the existing movements CSV and screen use the real selected share',async({page})=>{
  await page.goto('/#/finance/movements');await expect(page.locator('.f-page-head h1')).toBeVisible();await page.getByRole('button',{name:'USD',exact:true}).click();await page.locator('.f-toolbar select').nth(1).selectOption('party-company');
  const row=page.locator('.f-table tbody tr').filter({hasText:'DEMO-USD-01'});await expect(row.locator('td').nth(4)).toContainText('600.00');await expect(row.locator('td').nth(4)).toContainText('1,000.00');
  const file=await csvDownload(page,'Exportar CSV');expect(file.text).toContain('total_movement_amount');expect(file.text).toContain('1000.00,600.00,0.00');expect(file.text).not.toContain("'-250.00");
});

test('mobile reports, keyboard controls and print layout retain the complete statement',async({page})=>{
  await page.setViewportSize({width:390,height:844});await page.goto('/#/finance/overview');await page.getByRole('button',{name:'Abrir navegación'}).click();await page.getByRole('link',{name:'Informes',exact:true}).click();await expect(page.locator('.f-page-head h1')).toHaveText('Informes y estados de cuenta');await usdOwner(page);
  await expect(page.locator('.f-report-mobile')).toContainText('600.00');await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>{window.__printCalls=0;window.print=()=>window.__printCalls++;});await page.getByRole('button',{name:'Imprimir o guardar PDF',exact:true}).click();expect(await page.evaluate(()=>window.__printCalls)).toBe(1);
  await page.emulateMedia({media:'print'});await expect(page.locator('.f-report-desktop')).toBeVisible();await expect(page.locator('.f-report-mobile')).not.toBeVisible();await expect(page.locator('.f-sidebar')).not.toBeVisible();await expect(page.locator('.skip-link')).not.toBeVisible();expect(await page.locator('.f-report-table tfoot').evaluate(el=>getComputedStyle(el).display)).toBe('table-row-group');await expect(page.locator('.f-report-notes')).toContainText('No hay un saldo de origen');
});

test('US-005 evidence: supplier credit purchase captures currency and due date without a cash payment',async({page})=>{
  await page.goto('/#/purchases/new');await expect(page.getByRole('dialog')).toBeVisible();const before=await snapshot(page);
  await page.locator('#finance-direction').selectOption('payable');await page.locator('#finance-partyId').selectOption('party-supplier');await page.locator('#finance-amount').fill('123.45');await page.locator('#finance-description').fill('Compra a crédito de mercadería — US-005');await page.screenshot({path:'artifacts/US005-supplier-and-amount.png',animations:'disabled'});
  await page.getByRole('button',{name:'Continuar',exact:true}).click();await page.locator('#finance-currency').selectOption('USD');const due=await page.locator('#finance-dueOn').inputValue();await page.screenshot({path:'artifacts/US005-currency-and-due-date.png',animations:'disabled'});
  await page.getByRole('button',{name:'Continuar',exact:true}).click();await expect(page.locator('.f-entry-review')).toContainText('Paper House');await expect(page.locator('.f-entry-review')).toContainText('123.45');await page.screenshot({path:'artifacts/US005-credit-purchase-review.png',animations:'disabled'});
  await page.getByRole('button',{name:'Guardar en demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);const after=await snapshot(page);
  expect(after.movements).toEqual(before.movements);expect(after.obligations).toHaveLength(before.obligations.length+1);expect(after.obligations.at(-1)).toMatchObject({direction:'payable',partyId:'party-supplier',currency:'USD',dueOn:due,totalCents:12345});
});
