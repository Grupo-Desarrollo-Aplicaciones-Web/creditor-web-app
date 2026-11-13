<script setup>
import { computed, onMounted, reactive } from 'vue';
import Button from 'primevue/button';
import { formatDate, formatMoney, tr } from '../../../i18n/index.js';
import { businessToday, monthDate, validDate } from '../../../shared/domain/dates.js';
import { toCents } from '../../../shared/domain/amounts.js';
import { useAction } from '../../../shared/application/use-action.js';
import { canWrite, http } from '../../identity/application/session.js';
import { loanRequest } from '../domain/schedule.js';
import { createLoansApi } from '../infrastructure/loans-api.js';
import { useLoans } from '../application/use-loans.js';

const api = createLoansApi(http);
const { loans, detail, loading, detailLoading, error, open, refresh } = useLoans(api);
const action = useAction();
const { busy, error: actionError, notice } = action;
const draft = reactive({ name: '', currency: 'PEN', principal: '', annualRate: '', firstDueOn: businessToday(), installments: [''] });
const money = (amount, currency) => formatMoney(toCents(amount), currency);
const totalCents = computed(() => draft.installments.reduce((sum, amount) => sum + (Number.isFinite(Number(amount)) ? toCents(Number(amount)) : 0), 0));
function dueDate(index) {
  if (!validDate(draft.firstDueOn)) return '—';
  const date = monthDate(draft.firstDueOn, index);
  return validDate(date) ? formatDate(date) : '—';
}
function validationMessage(code) {
  return ({
    name: tr('Escribe un nombre de 2 a 120 caracteres.', 'Enter a name from 2 to 120 characters.'),
    amount: tr('Usa importes positivos de hasta 9.999.999,99 con máximo dos decimales.', 'Use positive amounts up to 9,999,999.99 with at most two decimal places.'),
    currency: tr('Selecciona PEN o USD.', 'Select PEN or USD.'),
    count: tr('Registra entre 1 y 60 cuotas mensuales.', 'Enter between 1 and 60 monthly installments.'),
    date: tr('Todas las cuotas deben vencer entre 2000 y 2100.', 'All installment dates must fall between 2000 and 2100.'),
    total: tr('La suma de cuotas debe cubrir el capital.', 'Scheduled installments must cover the principal.'),
    rate: tr('Usa una tasa de 0 a 100 con máximo dos decimales.', 'Use a rate from 0 to 100 with at most two decimal places.'),
  })[code];
}
async function registerLoan() {
  let id;
  if (await action.run(async () => {
    let request;
    try { request = loanRequest(draft); }
    catch (failure) { throw new Error(validationMessage(failure.code) || failure.message); }
    const result = await api.register(request);
    id = result.loan.id;
    Object.assign(draft, { name: '', principal: '', annualRate: '', installments: [''] });
  }, tr('Préstamo registrado.', 'Loan registered.'))) await refresh(id);
}
onMounted(() => refresh());
</script>

<template>
  <div class="f-page f-connected-page f-connected-stack">
    <header class="f-page-head">
      <div><span class="f-eyebrow">{{ tr('COBROS Y PAGOS', 'PAYMENTS AND COLLECTIONS') }}</span>
        <h1>{{ tr('Préstamos y cuotas', 'Loans and installments') }}</h1>
        <p>{{ tr('Consulta el capital y las cuotas mensuales pactadas de tu negocio.', 'Review your business principal and agreed monthly installments.') }}</p>
      </div>
      <div class="f-connected-header-actions">
        <RouterLink to="/workspace/payables" class="f-text-link">{{ tr('Cuentas por pagar', 'Accounts payable') }}</RouterLink>
        <Button severity="secondary" :label="tr('Actualizar', 'Refresh')" :disabled="busy || loading" @click="refresh()" />
      </div>
    </header>
    <p v-if="error" class="f-error" role="alert">{{ error }}</p>
    <p v-if="actionError" class="f-error" role="alert">{{ actionError }}</p>
    <p v-if="notice" class="f-success" role="status">{{ notice }}</p>
    <p v-if="loading || detailLoading" role="status">{{ tr('Cargando…', 'Loading…') }}</p>

    <section v-if="canWrite" class="f-card">
      <h2>{{ tr('Registrar préstamo', 'Register loan') }}</h2>
      <p>{{ tr('Copia las cuotas de tu acuerdo. La tasa es informativa y no recalcula los importes. Este registro no mueve dinero ni registra pagos de cuotas.', 'Copy the installments from your agreement. The rate is informational and does not recalculate amounts. This record does not move money or record installment payments.') }}</p>
      <form class="f-connected-form" @submit.prevent="registerLoan">
        <div class="f-connected-grid">
          <label>{{ tr('Nombre del préstamo', 'Loan name') }}<input v-model.trim="draft.name" required minlength="2" maxlength="120" :disabled="busy" /></label>
          <label>{{ tr('Capital del préstamo', 'Loan principal') }}<input v-model="draft.principal" required type="number" min="0.01" max="9999999.99" step="0.01" :disabled="busy" /></label>
          <label>{{ tr('Moneda del préstamo', 'Loan currency') }}<select v-model="draft.currency" :disabled="busy"><option>PEN</option><option>USD</option></select></label>
          <label>{{ tr('Tasa anual informativa (%)', 'Informational annual rate (%)') }}<input v-model="draft.annualRate" type="number" min="0" max="100" step="0.01" :disabled="busy" /></label>
          <label>{{ tr('Primer vencimiento', 'First due date') }}<input v-model="draft.firstDueOn" required type="date" min="2000-01-01" max="2100-12-31" :disabled="busy" /></label>
        </div>
        <h3>{{ tr('Cuotas mensuales pactadas', 'Agreed monthly installments') }}</h3>
        <div v-for="(_, index) in draft.installments" :key="index" class="f-connected-grid">
          <label>{{ tr('Importe de cuota', 'Installment amount') }} {{ index + 1 }}<input v-model="draft.installments[index]" required type="number" min="0.01" max="9999999.99" step="0.01" :disabled="busy" /></label>
          <div class="f-connected-inline"><span>{{ dueDate(index) }}</span>
            <Button severity="secondary" outlined type="button" :label="tr('Quitar cuota', 'Remove installment') + ' ' + (index + 1)" :disabled="busy || draft.installments.length === 1" @click="draft.installments.splice(index, 1)" />
          </div>
        </div>
        <div class="f-connected-inline">
          <Button severity="secondary" outlined type="button" :label="tr('Añadir cuota', 'Add installment')" :disabled="busy || draft.installments.length >= 60" @click="draft.installments.push('')" />
          <span>{{ tr('Total pactado', 'Agreed total') }}: {{ formatMoney(totalCents, draft.currency) }}</span>
        </div>
        <Button type="submit" :disabled="busy || loading" :label="tr('Guardar préstamo', 'Save loan')" />
      </form>
    </section>

    <section class="f-card">
      <h2>{{ tr('Préstamos registrados', 'Recorded loans') }}</h2>
      <p v-if="!loading && !error && !loans.length">{{ tr('Aún no hay préstamos registrados.', 'There are no recorded loans yet.') }}</p>
      <div v-if="loans.length" class="f-connected-table">
        <table class="f-table">
          <thead><tr><th>{{ tr('Préstamo', 'Loan') }}</th><th>{{ tr('Capital', 'Principal') }}</th><th>{{ tr('Cuotas', 'Installments') }}</th><th>{{ tr('Próxima fecha programada', 'Next scheduled date') }}</th></tr></thead>
          <tbody><tr v-for="loan in loans" :key="loan.id">
            <td><button type="button" class="f-text-link" :disabled="busy || loading" @click="open(loan.id)">{{ loan.name }}</button></td>
            <td>{{ money(loan.principal, loan.currency) }}</td><td>{{ loan.installmentCount }}</td>
            <td>{{ loan.nextDueOn ? formatDate(loan.nextDueOn) : tr('Sin fechas futuras', 'No future dates') }}</td>
          </tr></tbody>
        </table>
      </div>
    </section>
    <section v-if="detail" class="f-card" data-testid="loan-detail">
      <h2>{{ detail.loan.name }}</h2>
      <dl class="f-mini-list">
        <div><dt>{{ tr('Capital', 'Principal') }}</dt><dd>{{ money(detail.loan.principal, detail.loan.currency) }}</dd></div>
        <div><dt>{{ tr('Tasa anual informativa', 'Informational annual rate') }}</dt><dd>{{ detail.loan.annualRate === null ? tr('No registrada', 'Not recorded') : detail.loan.annualRate + '%' }}</dd></div>
        <div><dt>{{ tr('Frecuencia', 'Frequency') }}</dt><dd>{{ tr('Mensual', 'Monthly') }}</dd></div>
      </dl>
      <div class="f-connected-table">
        <table class="f-table" :aria-label="tr('Cronograma del préstamo', 'Loan schedule')">
          <thead><tr><th>{{ tr('Cuota', 'Installment') }}</th><th>{{ tr('Vencimiento', 'Due date') }}</th><th>{{ tr('Importe pactado', 'Agreed amount') }}</th></tr></thead>
          <tbody><tr v-for="item in detail.installments" :key="item.number"><td>{{ item.number }}</td><td>{{ formatDate(item.dueOn) }}</td><td>{{ money(item.amount, detail.loan.currency) }}</td></tr></tbody>
        </table>
      </div>
    </section>
  </div>
</template>
