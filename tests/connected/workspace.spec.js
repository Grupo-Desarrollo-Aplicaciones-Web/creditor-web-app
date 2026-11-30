import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

const password = 'Synthetic!Creditor2026';
const api = process.env.CREDITOR_E2E_API;

async function register(page) {
  const email = 'demo-' + randomUUID() + '@example.com';
  await page.goto('/');
  await expect(page.locator('.f-overview-hero')).toBeVisible();
  await page.getByRole('link', { name: 'Sign in to my business' }).click();
  await expect(page.locator('.f-sidebar')).toBeVisible();
  await page.getByRole('button', { name: 'Create a business', exact: true }).click();
  await page.getByLabel('Business', { exact: true }).fill('DEMO connected business');
  await page.getByLabel('Name', { exact: true }).fill('Demo Owner');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create business', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible();
  await expect(page.locator('.f-overview-hero')).toBeVisible();
  await expect(page.locator('.f-connected-banner')).toBeVisible();
  return email;
}

async function login(page, email) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible();
  await expect(page.locator('.f-overview-hero')).toBeVisible();
  await expect(page.locator('.f-connected-banner')).toBeVisible();
}

test('Vue saves a credit purchase and payment through the API and retrieves the private receipt', async ({ page, request }) => {
  const email = await register(page);
  await page.getByRole('button', { name: /I bought on credit/ }).click();
  await page.getByLabel('Supplier name').fill('DEMO supplier');
  await page.getByRole('button', { name: 'Save supplier' }).click();
  await expect(page.getByText('Supplier registered.')).toBeVisible();

  await page.getByLabel('Purchase reference').fill('DEMO-100');
  await page.getByLabel('Purchase description').fill('Synthetic stock purchased on credit');
  await page.getByLabel('Purchase amount').fill('125.75');
  await page.getByRole('button', { name: 'Save purchase' }).click();
  await expect(page.getByTestId('outstanding-balance')).toContainText('125.75');

  await page.getByLabel('Payment amount').fill('25.50');
  await page.getByLabel('Payment note').fill('DEMO partial payment');
  await page.getByRole('button', { name: 'Record payment' }).click();
  await expect(page.getByTestId('outstanding-balance')).toContainText('100.25');
  await expect(page.getByText('DEMO partial payment')).toBeVisible();
  await page.getByLabel('Payment amount').fill('10.25');
  await page.getByLabel('Payment note').fill('DEMO second payment');
  await page.getByRole('button', { name: 'Record payment' }).click();
  await expect(page.getByTestId('outstanding-balance')).toContainText('90.00');
  await expect(page.getByText('DEMO second payment')).toBeVisible();

  await page.getByText('Purchase receipt', { exact: true }).click();
  const receipt = page.locator('details').filter({ has: page.getByText('Purchase receipt', { exact: true }) });
  const content = Buffer.from('%PDF-1.4\nSynthetic receipt\n%%EOF\n');
  await receipt.locator('input[type=file]').setInputFiles({ name: 'demo.pdf', mimeType: 'application/pdf', buffer: content });
  await receipt.getByRole('button', { name: 'Attach' }).click();
  await expect(receipt.getByText('File saved.')).toBeVisible();
  const receiptDownload = page.waitForEvent('download');
  await receipt.getByRole('button', { name: 'Download', exact: true }).click();
  expect((await receiptDownload).suggestedFilename()).toBe('Purchase receipt.pdf');
  const csvDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  expect((await csvDownload).suggestedFilename()).toBe('creditor-purchases.csv');

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await login(page, email);
  await expect(page.locator('.f-compact-row')).toContainText('DEMO-100');
  await page.getByRole('link', { name: 'Payments and collections', exact: true }).click();
  await page.getByRole('button', { name: 'DEMO-100' }).click();
  await expect(page.getByTestId('outstanding-balance')).toContainText('90.00');
  await expect(page.getByText('DEMO partial payment')).toBeVisible();
  await expect(page.getByText('DEMO second payment')).toBeVisible();

  const auth = await request.post(api + '/auth/login', { data: { email, password } });
  expect(auth.ok()).toBeTruthy();
  const { accessToken } = await auth.json();
  const headers = { Authorization: 'Bearer ' + accessToken };
  const response = await request.get(api + '/purchases', { headers });
  expect(response.ok()).toBeTruthy();
  const { items } = await response.json();
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ reference: 'DEMO-100', amount: 125.75, paidAmount: 35.75, balance: 90 });
  const document = await request.get(api + '/purchases/' + items[0].id + '/receipt', { headers });
  expect(await document.body()).toEqual(content);

  const other = await request.post(api + '/purchases', { headers, data: {
    supplierId: items[0].supplierId, reference: 'DEMO-USD', description: 'USD purchase outside the filter',
    currency: 'USD', amount: 50, purchasedOn: items[0].purchasedOn, dueOn: items[0].dueOn,
  } });
  expect(other.status()).toBe(201);
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('button', { name: 'DEMO-USD', exact: true })).toBeVisible();
  await page.getByLabel('Filter by supplier').selectOption(items[0].supplierId);
  await page.getByLabel('Filter by currency').selectOption('PEN');
  await page.getByLabel('Filter by status').selectOption(items[0].status);
  await page.getByLabel('Due from').fill(items[0].dueOn);
  await page.getByLabel('Due to').fill(items[0].dueOn);
  await expect(page.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page.getByRole('button', { name: 'DEMO-USD', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'DEMO-100', exact: true })).toBeVisible();
  const filteredDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  const filteredCsv = await readFile(await (await filteredDownload).path(), 'utf8');
  expect(filteredCsv).toContain('DEMO-100');
  expect(filteredCsv).not.toContain('DEMO-USD');
  await expect(page.locator('dl[aria-label="Matching balances by currency"]')).toContainText('90.00');
  await page.getByRole('button', { name: 'DEMO-100', exact: true }).click();
  await page.getByLabel('Payment amount').fill('90.00');
  await page.getByLabel('Payment note').fill('DEMO final payment');
  await page.getByRole('button', { name: 'Record payment' }).click();
  await expect(page.getByTestId('outstanding-balance')).toContainText('0.00');
  await expect(page.getByText('DEMO final payment')).toBeVisible();
  await expect(page.getByRole('button', { name: 'DEMO-100', exact: true })).toHaveCount(0);
  await expect(page.getByText('No purchases match the filters.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Record payment', exact: true })).toHaveCount(0);
  const settledDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download CSV' }).click();
  const emptyCsv = await readFile(await (await settledDownload).path(), 'utf8');
  expect(emptyCsv).not.toContain('DEMO-100');
  expect(emptyCsv).not.toContain('DEMO-USD');
  await page.route(api + '/purchases/summary*', route => route.abort());
  await page.getByRole('button', { name: 'Refresh', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Could not reach CREDITOR.');
  await expect(page.getByRole('button', { name: 'Download CSV' })).toBeDisabled();
  await page.unroute(api + '/purchases/summary*');

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.getByRole('button', { name: 'DEMO-USD', exact: true })).toBeVisible();
});

test('Vue saves an agreed loan schedule and retrieves it after signing in again', async ({ page, request }, testInfo) => {
  const email = await register(page);
  await page.getByRole('link', { name: 'Payments and collections', exact: true }).click();
  await page.getByRole('link', { name: 'Loans and installments', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Loans and installments', exact: true })).toBeVisible();
  await page.getByLabel('Loan name', { exact: true }).fill('DEMO working capital');
  await page.getByLabel('Loan principal').fill('900.01');
  await page.getByLabel('Loan currency').selectOption('USD');
  await page.getByLabel('Informational annual rate (%)').fill('8.50');
  await page.getByLabel('First due date').fill('2030-01-31');
  await page.getByLabel('Installment amount 1', { exact: true }).fill('450.00');
  await page.getByRole('button', { name: 'Add installment', exact: true }).click();
  await page.getByLabel('Installment amount 2', { exact: true }).fill('450.00');
  await page.getByRole('button', { name: 'Save loan', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Scheduled installments must cover the principal.');
  await expect(page.getByRole('button', { name: 'DEMO working capital', exact: true })).toHaveCount(0);
  await page.getByLabel('Installment amount 1', { exact: true }).fill('450.01');
  await page.getByLabel('Installment amount 2', { exact: true }).fill('460.00');
  await page.getByRole('button', { name: 'Save loan', exact: true }).click();
  await expect(page.getByText('Loan registered.', { exact: true })).toBeVisible();
  await expect(page.getByTestId('loan-detail')).toContainText('900.01');
  await expect(page.getByTestId('loan-detail')).toContainText('8.5%');
  await expect(page.getByRole('table', { name: 'Loan schedule' }).locator('tbody tr')).toHaveCount(2);
  await expect(page.getByRole('table', { name: 'Loan schedule' })).toContainText('450.01');
  await expect(page.getByRole('table', { name: 'Loan schedule' })).toContainText('460.00');

  const auth = await request.post(api + '/auth/login', { data: { email, password } });
  expect(auth.ok()).toBeTruthy();
  const { accessToken } = await auth.json();
  const headers = { Authorization: 'Bearer ' + accessToken };
  const list = await request.get(api + '/loans', { headers });
  expect(list.ok()).toBeTruthy();
  const { items } = await list.json();
  expect(items).toHaveLength(1);
  expect(items[0]).toMatchObject({ name: 'DEMO working capital', principal: 900.01, currency: 'USD',
    annualRate: 8.5, installmentCount: 2, nextDueOn: '2030-01-31' });
  const response = await request.get(api + '/loans/' + items[0].id, { headers });
  expect(response.ok()).toBeTruthy();
  expect((await response.json()).installments).toEqual([
    { number: 1, dueOn: '2030-01-31', amount: 450.01 },
    { number: 2, dueOn: '2030-02-28', amount: 460 },
  ]);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sign in', exact: true })).toBeVisible();
  await login(page, email);
  await page.getByRole('link', { name: 'Payments and collections', exact: true }).click();
  await page.getByRole('link', { name: 'Loans and installments', exact: true }).click();
  await page.getByRole('button', { name: 'DEMO working capital', exact: true }).click();
  await expect(page.getByTestId('loan-detail')).toContainText('900.01');
  await expect(page.getByRole('table', { name: 'Loan schedule' }).locator('tbody tr')).toHaveCount(2);
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
  expect((await page.locator('.f-sidebar').boundingBox()).y).toBe(0);
  await expect(page.locator('.skip-link')).not.toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('loans-desktop.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo({ top: 0, behavior: 'instant' }); });
  await expect(page.locator('.skip-link')).not.toBeInViewport();
  await page.screenshot({ path: testInfo.outputPath('loans-mobile.png'), fullPage: true });
});

test('Treasury keeps the holder separate from the assigned owner in the real ledger', async ({ page }) => {
  await register(page);
  await page.getByRole('link', { name: 'My business', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'My business', exact: true })).toBeVisible();
  await page.getByLabel('Party name').fill('Demo Holder');
  await page.getByRole('button', { name: 'Save party' }).click();
  await expect(page.getByText('Party registered.')).toBeVisible();
  await page.getByLabel('Party name').fill('Demo Owner Co');
  await page.getByLabel('Party type').selectOption('company');
  await page.getByRole('button', { name: 'Save party' }).click();
  await expect(page.getByLabel('Project owner').locator('option', { hasText: 'Demo Owner Co' })).toHaveCount(1);
  await page.getByRole('link', { name: 'My money', exact: true }).click();
  await page.getByRole('combobox', { name: /^Holder/ }).selectOption({ label: 'Demo Holder' });

  await page.getByLabel('Account name').fill('Demo USD Cash');
  await page.getByLabel('Account currency').selectOption('USD');
  await page.getByRole('button', { name: 'Save account' }).click();
  await expect(page.getByTestId('cash-balance')).toContainText('0.00');

  await page.getByLabel('Movement amount').fill('100.25');
  await page.getByLabel('Movement reference').fill('DEMO-CASH-01');
  await page.getByLabel('Movement description').fill('Fictional deposit');
  await page.getByRole('button', { name: 'Save movement' }).click();
  await expect(page.getByTestId('cash-balance')).toContainText('100.25');
  await expect(page.getByTestId('unassigned-balance')).toContainText('100.25');

  await page.getByText('Classify remaining funds', { exact: true }).click();
  const allocation = page.locator('details').filter({ has: page.getByText('Classify remaining funds', { exact: true }) });
  await allocation.getByRole('button', { name: 'Add allocation' }).click();
  await allocation.getByLabel('Economic owner').selectOption({ label: 'Demo Owner Co' });
  await allocation.getByLabel('Responsible party').selectOption({ label: 'Demo Holder' });
  await allocation.getByLabel('Allocated amount').fill('80.10');
  await allocation.getByRole('button', { name: 'Save allocations' }).click();
  await expect(page.getByTestId('cash-balance')).toContainText('100.25');
  await expect(page.getByTestId('unassigned-balance')).toContainText('20.15');
  await expect(page.locator('dt', { hasText: 'Demo Owner Co' }).locator('..').locator('dd')).toContainText('80.10');
  await page.getByRole('link', { name: 'Reports', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Account statement', exact: true })).toBeVisible();
  await expect(page.getByText('DEMO-CASH-01', { exact: true }).first()).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Open navigation' }).click();
  await page.getByRole('link', { name: 'Home', exact: true }).click();
  await expect(page.locator('.f-overview-hero')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('a Viewer can read only their business and receives no write controls', async ({ page, request }) => {
  const ownerEmail = await register(page);
  const auth = await request.post(api + '/auth/login', { data: { email: ownerEmail, password } });
  expect(auth.ok()).toBeTruthy();
  const { accessToken } = await auth.json();
  const headers = { Authorization: 'Bearer ' + accessToken };
  const supplier = await request.post(api + '/suppliers', { headers, data: { name: 'DEMO visible supplier' } });
  expect(supplier.status()).toBe(201);
  const { id: supplierId } = await supplier.json();
  const purchase = await request.post(api + '/purchases', {
    headers, data: { supplierId, reference: 'DEMO-VIEW', description: 'Viewer sample purchase',
      amount: 8.75, currency: 'PEN', purchasedOn: '2026-01-02', dueOn: '2026-02-02' },
  });
  expect(purchase.status()).toBe(201);

  const loan = await request.post(api + '/loans', { headers, data: {
    name: 'DEMO visible loan', principal: 80, currency: 'PEN', firstDueOn: '2030-01-31', installments: [40, 40],
  } });
  expect(loan.status()).toBe(201);

  const viewerEmail = 'viewer-' + randomUUID() + '@example.com';
  const viewer = await request.post(api + '/users', {
    headers, data: { name: 'Demo Reader', role: 'Viewer', email: viewerEmail, password },
  });
  expect(viewer.status()).toBe(201);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await login(page, viewerEmail);
  await page.getByRole('link', { name: 'Payments and collections', exact: true }).click();
  await expect(page.getByRole('button', { name: 'DEMO-VIEW' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save supplier' })).toHaveCount(0);
  await page.getByRole('button', { name: 'DEMO-VIEW' }).click();
  await expect(page.getByRole('button', { name: 'Record payment' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Loans and installments', exact: true }).click();
  await page.getByRole('button', { name: 'DEMO visible loan', exact: true }).click();
  await expect(page.getByTestId('loan-detail')).toContainText('80.00');
  await expect(page.getByRole('button', { name: 'Save loan', exact: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await register(page);
  await page.getByRole('link', { name: 'Payments and collections', exact: true }).click();
  await expect(page.getByText('There are no purchases yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'DEMO-VIEW' })).toHaveCount(0);
  await page.getByRole('link', { name: 'Loans and installments', exact: true }).click();
  await expect(page.getByText('There are no recorded loans yet.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'DEMO visible loan', exact: true })).toHaveCount(0);
});
