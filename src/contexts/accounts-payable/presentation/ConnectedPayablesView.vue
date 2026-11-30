<script setup>
import { computed, nextTick, onMounted, reactive } from 'vue';
import { useRoute } from 'vue-router';
import Button from 'primevue/button';
import { formatDate, formatMoney, t, tr } from '../../../i18n/index.js';
import { businessToday as today } from '../../../shared/domain/dates.js';
import { toCents } from '../../../shared/domain/amounts.js';
import { useAction } from '../../../shared/application/use-action.js';
import { downloadFile } from '../../../shared/presentation/download.js';
import { canWrite, http } from '../../identity/application/session.js';
import { parseAmount } from '../domain/money.js';
import { usePayables } from '../application/use-payables.js';
import { createPayablesApi } from '../infrastructure/payables-api.js';
import StatusBadge from './StatusBadge.vue';
import PrivateDocument from './PrivateDocument.vue';

const route = useRoute();
const api = createPayablesApi(http);
const { suppliers, purchases, purchase, payments, summary, appliedFilters, error, loading, historyLoading, open, refresh } = usePayables(api);
const action = useAction();
const { busy, error: actionError, notice } = action;
const supplier = reactive({ name: '', email: '', taxId: '', phone: '' });
const emptyFilters = { query: '', supplierId: '', currency: '', status: '', dueFrom: '', dueTo: '' };
const filters = reactive({ ...emptyFilters });
const filtersChanged = computed(() => Object.keys(filters)
  .some(key => filters[key] !== (appliedFilters.value[key] ?? '')));
const hasFilters = computed(() => Object.values(appliedFilters.value).some(Boolean));
const draft = reactive({ supplierId: '', reference: '', description: '', amount: '', currency: 'PEN', purchasedOn: today(), dueOn: today() });
const payment = reactive({ amount: '', paidOn: today(), note: '' });
const supplierNames = computed(() => new Map(suppliers.value.map(item => [item.id, item.name])));
const money = (amount, currency) => formatMoney(toCents(amount), currency);

function applyFilters() {
  return refresh(null, { ...filters });
}
function clearFilters() {
  Object.assign(filters, emptyFilters);
  return applyFilters();
}

function amountOf(value) {
  const cents = parseAmount(value);
  if (cents === null) throw new Error(t('errors.amount'));
  return cents / 100;
}
async function registerSupplier() {
  if (await action.run(async () => {
    const created = await api.registerSupplier({ ...supplier });
    Object.assign(supplier, { name: '', email: '', taxId: '', phone: '' });
    draft.supplierId = created.id;
  }, tr('Proveedor registrado.', 'Supplier registered.'))) await refresh();
}
async function registerPurchase() {
  let id;
  if (await action.run(async () => {
    const created = await api.registerPurchase({ ...draft, amount: amountOf(draft.amount) });
    id = created.id;
    Object.assign(draft, { reference: '', description: '', amount: '' });
  }, tr('Compra registrada.', 'Purchase registered.'))) await refresh(id);
}
async function recordPayment() {
  const id = purchase.value.id;
  if (await action.run(async () => {
    await api.recordPayment(id, { ...payment, amount: amountOf(payment.amount) });
    Object.assign(payment, { amount: '', note: '' });
  }, tr('Abono registrado.', 'Payment recorded.'))) await refresh(id);
}

onMounted(async () => {
  await refresh();
  if (route.query.entry === 'purchase') {
    await nextTick();
    document.getElementById(suppliers.value.length ? 'credit-purchase-form' : 'supplier-form')?.focus();
  }
});
</script>

<template>
  <div class="f-page f-connected-page f-connected-stack">
    <header class="f-page-head">
      <div><span class="f-eyebrow">{{ tr('PASO A PASO', 'STEP BY STEP') }}</span><h1>{{ tr('Cuentas por pagar', 'Accounts payable') }}</h1><p>{{ tr('Registra compras a crédito y abonos a tus proveedores.', 'Record credit purchases and payments to suppliers.') }}</p></div>
      <div class="f-connected-header-actions">
      <RouterLink to="/workspace/loans" class="f-text-link">{{ tr('Préstamos y cuotas', 'Loans and installments') }}</RouterLink>
      <Button severity="secondary" :label="tr('Actualizar', 'Refresh')" :disabled="loading || busy" @click="refresh()" />
      <Button severity="secondary" :label="tr('Descargar CSV', 'Download CSV')"
        :disabled="busy || loading || filtersChanged || Boolean(error)"
        @click="action.run(async () => downloadFile(await api.exportPurchases(appliedFilters), 'creditor-purchases.csv'))" />
    </div>
    </header>
    <p v-if="error" class="f-error" role="alert">{{ error }}</p>
  <p v-if="actionError" class="f-error" role="alert">{{ actionError }}</p>
  <p v-if="notice" class="f-success" role="status">{{ notice }}</p>
  <p v-if="loading" role="status">{{ t('common.loading') }}</p>

  <div v-if="canWrite" class="f-connected-grid">
    <section class="f-card">
      <h2 id="supplier-form" tabindex="-1">{{ tr('Registrar proveedor', 'Register supplier') }}</h2>
      <form class="f-connected-form" aria-labelledby="supplier-fields" @submit.prevent="registerSupplier">
        <span id="supplier-fields" class="sr-only">{{ tr('Nuevo proveedor', 'New supplier') }}</span>
        <label>{{ tr('Nombre del proveedor', 'Supplier name') }}<input v-model.trim="supplier.name" required minlength="2" maxlength="160" /></label>
        <label>{{ tr('Correo del proveedor', 'Supplier email') }}<input v-model.trim="supplier.email" type="email" maxlength="254" /></label>
        <label>{{ tr('Identificador tributario', 'Tax ID') }}<input v-model.trim="supplier.taxId" maxlength="32" /></label>
        <label>{{ tr('Teléfono del proveedor', 'Supplier phone') }}<input v-model.trim="supplier.phone" type="tel" maxlength="30" /></label>
        <Button type="submit" :disabled="busy || loading" :label="tr('Guardar proveedor', 'Save supplier')" />
      </form>
    </section>
    <section class="f-card">
      <h2 id="credit-purchase-form" tabindex="-1">{{ tr('Registrar compra a crédito', 'Register credit purchase') }}</h2>
      <form class="f-connected-form" @submit.prevent="registerPurchase">
        <label>{{ tr('Proveedor', 'Supplier') }}<select v-model="draft.supplierId" required>
          <option value="" disabled>{{ tr('Selecciona un proveedor', 'Choose a supplier') }}</option>
          <option v-for="item in suppliers" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select></label>
        <label>{{ tr('Referencia de compra', 'Purchase reference') }}<input v-model.trim="draft.reference" required minlength="2" maxlength="80" /></label>
        <label>{{ tr('Descripción de compra', 'Purchase description') }}<input v-model.trim="draft.description" required minlength="3" maxlength="200" /></label>
        <div class="f-connected-grid">
          <label>{{ tr('Importe de compra', 'Purchase amount') }}<input v-model="draft.amount" required type="number" min="0.01" max="9999999.99" step="0.01" /></label>
          <label>{{ tr('Moneda', 'Currency') }}<select v-model="draft.currency"><option>PEN</option><option>USD</option></select></label>
          <label>{{ tr('Fecha de compra', 'Purchase date') }}<input v-model="draft.purchasedOn" required type="date" min="2000-01-01" :max="today()" /></label>
          <label>{{ tr('Vencimiento', 'Due date') }}<input v-model="draft.dueOn" required type="date" :min="draft.purchasedOn" max="2100-12-31" /></label>
        </div>
        <Button type="submit" :disabled="busy || loading || !suppliers.length" :label="tr('Guardar compra', 'Save purchase')" />
      </form>
    </section>
  </div>

  <section class="f-card">
    <h2>{{ tr('Compras registradas', 'Recorded purchases') }}</h2>
    <form class="f-connected-form" @submit.prevent="applyFilters">
      <div class="f-connected-grid">
        <label>{{ tr('Buscar compras', 'Search purchases') }}<input v-model.trim="filters.query" type="search" maxlength="120" /></label>
        <label>{{ tr('Filtrar por proveedor', 'Filter by supplier') }}<select v-model="filters.supplierId">
          <option value="">{{ tr('Todos los proveedores', 'All suppliers') }}</option>
          <option v-for="item in suppliers" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select></label>
        <label>{{ tr('Filtrar por moneda', 'Filter by currency') }}<select v-model="filters.currency">
          <option value="">{{ tr('Todas las monedas', 'All currencies') }}</option><option>PEN</option><option>USD</option>
        </select></label>
        <label>{{ tr('Filtrar por estado', 'Filter by status') }}<select v-model="filters.status">
          <option value="">{{ tr('Todos los estados', 'All statuses') }}</option>
          <option v-for="status in ['pending', 'dueSoon', 'overdue', 'settled']" :key="status" :value="status">
            {{ t('purchase.' + status) }}
          </option>
        </select></label>
        <label>{{ tr('Vence desde', 'Due from') }}<input v-model="filters.dueFrom" type="date" :max="filters.dueTo || undefined" /></label>
        <label>{{ tr('Vence hasta', 'Due to') }}<input v-model="filters.dueTo" type="date" :min="filters.dueFrom || undefined" /></label>
      </div>
      <div class="f-connected-inline">
        <Button type="submit" :disabled="busy || loading" :label="tr('Aplicar filtros', 'Apply filters')" />
        <Button type="button" severity="secondary" outlined :disabled="busy || loading" :label="tr('Limpiar filtros', 'Clear filters')" @click="clearFilters" />
      </div>
      <p v-if="filtersChanged" class="f-small">{{ tr('Aplica los filtros para actualizar la lista y el CSV.', 'Apply filters to update the list and CSV.') }}</p>
    </form>
    <dl v-if="summary" class="f-mini-list" :aria-label="tr('Saldos del resultado por moneda', 'Matching balances by currency')">
      <div v-for="item in summary.currencies" :key="item.currency">
        <dt>{{ tr('Saldo pendiente', 'Outstanding balance') }} · {{ item.currency }}</dt>
        <dd>{{ money(item.outstandingBalance, item.currency) }}</dd>
      </div>
    </dl>
    <p v-if="!loading && !error && !purchases.length">{{ hasFilters
      ? tr('No hay compras que coincidan con los filtros.', 'No purchases match the filters.')
      : tr('Aún no hay compras.', 'There are no purchases yet.') }}</p>
    <div v-if="purchases.length" class="f-connected-table">
      <table class="f-table">
        <thead><tr><th>{{ tr('Referencia', 'Reference') }}</th><th>{{ tr('Proveedor', 'Supplier') }}</th>
          <th>{{ tr('Vencimiento', 'Due date') }}</th><th>{{ tr('Saldo', 'Balance') }}</th><th>{{ tr('Estado', 'Status') }}</th></tr></thead>
        <tbody><tr v-for="item in purchases" :key="item.id">
          <td><button class="f-text-link" type="button" :disabled="busy || loading" @click="open(item)">{{ item.reference }}</button></td>
          <td>{{ supplierNames.get(item.supplierId) }}</td><td>{{ formatDate(item.dueOn) }}</td>
          <td>{{ money(item.balance, item.currency) }}</td><td><StatusBadge :status="item.status" /></td>
        </tr></tbody>
      </table>
    </div>
  </section>

  <section v-if="purchase" :key="purchase.id" class="f-card" aria-labelledby="purchase-title">
    <h2 id="purchase-title">{{ purchase.reference }}</h2>
    <p>{{ purchase.description }}</p>
    <p>{{ tr('Saldo pendiente', 'Outstanding balance') }} <strong data-testid="outstanding-balance">{{ money(purchase.balance, purchase.currency) }}</strong></p>
    <PrivateDocument :label="tr('Comprobante de compra', 'Purchase receipt')" :can-write="canWrite"
      :request="file => api.document(purchase.id, null, file)" />
    <form v-if="canWrite && purchase.balance > 0" class="f-connected-form" @submit.prevent="recordPayment">
      <div class="f-connected-grid">
        <label>{{ tr('Importe del abono', 'Payment amount') }}<input v-model="payment.amount" required type="number" min="0.01" :max="purchase.balance" step="0.01" /></label>
        <label>{{ tr('Fecha del abono', 'Payment date') }}<input v-model="payment.paidOn" required type="date" :min="purchase.purchasedOn" :max="today()" /></label>
        <label>{{ tr('Nota del abono', 'Payment note') }}<input v-model.trim="payment.note" maxlength="200" /></label>
      </div>
      <Button type="submit" :disabled="busy || loading || historyLoading" :label="tr('Registrar abono', 'Record payment')" />
    </form>
    <h3>{{ tr('Historial de abonos', 'Payment history') }}</h3>
    <p v-if="historyLoading" role="status">{{ t('common.loading') }}</p>
    <p v-else-if="!payments.length">{{ tr('Aún no hay abonos.', 'There are no payments yet.') }}</p>
    <ul v-else>
      <li v-for="item in payments" :key="item.id">
        {{ money(item.amount, item.currency) }} · {{ formatDate(item.paidOn) }} {{ item.note }}
        <PrivateDocument :label="tr('Comprobante de abono', 'Payment voucher')" :can-write="canWrite"
          :request="file => api.document(purchase.id, item.id, file)" />
      </li>
    </ul>
  </section>
  </div>
</template>
