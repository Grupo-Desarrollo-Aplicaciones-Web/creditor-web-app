import {test,expect} from '@playwright/test';
const key='creditor.finance.demo.v1';
const snapshot=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).data,key);
const cash=data=>data.movements.filter(m=>m.accountId==='account-pen').reduce((sum,m)=>sum+m.signedCents,0);
async function home(page){await page.goto('/#/finance/overview');await expect(page.locator('.f-page-head h1')).toHaveText('Inicio');}
async function next(page){await page.getByRole('button',{name:'Continuar',exact:true}).click();}

test('first sale is guided, reviewed without writes, then saved once and easy to find',async({page})=>{
  await home(page);const before=await snapshot(page);
  await page.getByRole('button',{name:'Recibí dinero',exact:false}).click();
  await expect(page.locator('.f-step-title')).toHaveText('Paso 1: Qué pasó');
  await expect(page.locator('#finance-direction')).toHaveValue('in');await expect(page.locator('#finance-kind')).toHaveValue('income');
  await expect(page.locator('#finance-amount')).toHaveValue('');
  await page.getByLabel('Importe', {exact:false}).fill('50');await page.locator('#finance-description').fill('Venta de productos de prueba');await next(page);
  await expect(page.locator('.f-step-title')).toHaveText('Paso 2: Cuenta y dueño');
  await page.locator('#finance-accountId').selectOption('account-pen');await page.locator('.f-allocation-row>label select').selectOption('party-company');await next(page);
  await expect(page.locator('.f-step-title')).toHaveText('Paso 3: Revisar');
  await expect(page.locator('.f-entry-review')).toContainText('50.00');await expect(page.locator('.f-entry-review')).toContainText('Andes Studio');
  expect(await snapshot(page)).toEqual(before);
  await page.getByRole('button',{name:'Guardar en demo',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Entrada guardada');
  const after=await snapshot(page);expect(after.movements).toHaveLength(before.movements.length+1);expect(cash(after)).toBe(cash(before)+5000);
  await page.getByRole('link',{name:'Ver lo que anoté',exact:false}).click();await expect(page.locator('.f-page-head h1')).toHaveText('Entradas y salidas');
  await expect(page.locator('.f-table tbody')).toContainText('Venta de productos de prueba');
});

test('back preserves an expense draft and cancelling never changes saved data',async({page})=>{
  await home(page);const before=await snapshot(page);await page.getByRole('button',{name:'Pagué un gasto',exact:false}).click();
  await expect(page.locator('#finance-direction')).toHaveValue('out');await expect(page.locator('#finance-kind')).toHaveValue('expense');
  await page.locator('#finance-amount').fill('25');await page.locator('#finance-description').fill('Compra de mercadería');await next(page);await next(page);
  await page.getByRole('button',{name:'Atrás',exact:true}).click();await page.getByRole('button',{name:'Atrás',exact:true}).click();
  await expect(page.locator('#finance-description')).toHaveValue('Compra de mercadería');await page.locator('#finance-amount').fill('30');await next(page);
  await expect(page.locator('.f-allocation-row input')).toHaveValue('30');await next(page);await expect(page.locator('.f-entry-review')).toContainText('30.00');
  await page.getByRole('button',{name:'Cancelar',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);expect(await snapshot(page)).toEqual(before);
});

test('a guided debt records what is owed without inventing cash',async({page})=>{
  await home(page);const before=await snapshot(page);await page.getByRole('button',{name:'Debo o me deben',exact:false}).click();
  await page.locator('#finance-direction').selectOption('receivable');await page.locator('#finance-partyId').selectOption('party-client');await page.locator('#finance-amount').fill('75');await page.locator('#finance-description').fill('Venta pendiente de cobro');await next(page);
  await expect(page.locator('#finance-dueOn')).toBeVisible();await page.locator('#finance-ownerId').selectOption('party-company');await next(page);
  await expect(page.locator('.f-entry-review')).toContainText('Anotar esta deuda no cambia tu dinero');await page.getByRole('button',{name:'Guardar en demo',exact:true}).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);const after=await snapshot(page);expect(after.obligations).toHaveLength(before.obligations.length+1);expect(cash(after)).toBe(cash(before));
});

test('bad amounts and overallocated shares explain the problem and preserve the draft',async({page})=>{
  await home(page);const before=await snapshot(page);await page.getByRole('button',{name:'Recibí dinero',exact:false}).click();
  await page.locator('#finance-amount').fill('0');await page.locator('#finance-description').fill('Venta de prueba');await next(page);await expect(page.getByRole('alert')).toContainText('importe positivo');await expect(page.locator('.f-step-title')).toContainText('Paso 1');
  await page.locator('#finance-amount').fill('10');await next(page);await page.locator('.f-allocation-extra summary').click();await page.locator('.f-allocation-row input').fill('11');await next(page);await expect(page.getByRole('alert')).toContainText('no puede superar');await expect(page.locator('.f-step-title')).toContainText('Paso 2');
  await page.locator('.f-allocation-row input').fill('5');await next(page);await expect(page.locator('.f-entry-review')).toContainText('5.00');expect(await snapshot(page)).toEqual(before);
});

test('mobile navigation keeps focus inside, closes with Escape and returns to the opener',async({page})=>{
  await page.setViewportSize({width:390,height:844});await home(page);const opener=page.getByRole('button',{name:'Abrir navegación'});await opener.click();
  await expect(page.locator('.f-content-shell')).toHaveAttribute('inert','');await expect(page.getByRole('button',{name:'Cerrar menú',exact:true})).toBeVisible();
  const first=page.locator('.f-sidebar .f-brand');const last=page.getByRole('link',{name:'Necesito ayuda',exact:false});
  await last.focus();await page.keyboard.press('Tab');await expect(first).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(last).toBeFocused();
  await page.keyboard.press('Escape');await expect(opener).toBeFocused();await expect(page.locator('.f-content-shell')).not.toHaveAttribute('inert','');
});

test('large text and guided controls reflow on small screens and at equivalent 200 percent zoom',async({page})=>{
  for(const width of [1440,720,390,320]){
    await page.setViewportSize({width,height:900});await home(page);
    expect(await page.locator('.f-start>p').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await page.getByRole('button',{name:'Recibí dinero',exact:false}).click();
    const box=await page.getByRole('dialog').boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width+1);
    for(const selector of ['#finance-amount','#finance-description'])expect(await page.locator(selector).evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    const button=await page.getByRole('button',{name:'Continuar',exact:true}).boundingBox();expect(button.height).toBeGreaterThanOrEqual(44);
    await expect(page.getByRole('button',{name:'Continuar',exact:true})).toBeInViewport();
    const contentBox=await page.locator('.f-dialog .p-dialog-content').boundingBox(),footerBox=await page.locator('.f-dialog .p-dialog-footer').boundingBox();expect(contentBox.y+contentBox.height).toBeLessThanOrEqual(footerBox.y+1);
    await page.locator('#finance-amount').fill('12');await page.locator('#finance-description').fill('Venta con letra grande');await next(page);await next(page);
    await expect(page.locator('.f-entry-review')).toContainText('12.00');await page.getByRole('button',{name:'Cancelar',exact:true}).click();await expect(page.getByRole('dialog')).toHaveCount(0);
  }
});
