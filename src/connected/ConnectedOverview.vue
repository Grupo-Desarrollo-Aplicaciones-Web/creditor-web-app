<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import { useRouter } from 'vue-router';
import Button from 'primevue/button';
import { formatMoney, tr } from '../i18n/index.js';
import { canWrite, http } from '../contexts/identity/application/session.js';
import { createPayablesApi } from '../contexts/accounts-payable/infrastructure/payables-api.js';
import { createTreasuryApi } from '../contexts/treasury/infrastructure/treasury-api.js';
import { failureMessage } from '../shared/application/use-action.js';
import { CURRENCIES, toCents } from '../shared/domain/amounts.js';
import FinanceStartActions from '../finance/FinanceStartActions.vue';
import FinanceBalanceHero from '../finance/FinanceBalanceHero.vue';

const router = useRouter();
const payables = createPayablesApi(http);
const treasury = createTreasuryApi(http);
const lifetime = new AbortController();
const overview = shallowRef(null);
const currency = ref('PEN');
const error = ref('');
const positions = computed(() => overview.value?.positions.filter(item => item.currency === currency.value) ?? []);
const purchases = computed(() => overview.value?.purchases.filter(item => item.currency === currency.value && item.balance > 0) ?? []);
const cash = computed(() => positions.value.reduce((total, item) => total + toCents(item.cashBalance), 0));
const unassigned = computed(() => positions.value.reduce((total, item) => total + toCents(item.unassignedBalance), 0));
const due = computed(() => purchases.value.reduce((total, item) => total + toCents(item.balance), 0));
const upcoming = computed(() => [...purchases.value].sort((a, b) => a.dueOn.localeCompare(b.dueOn)).slice(0, 5));
const money = amount => formatMoney(amount, currency.value);

async function load() {
  error.value = '';
  try {
    const { signal } = lifetime;
    const [funds, purchases, suppliers] = await Promise.all([
      treasury.funds(signal), payables.purchases(signal), payables.suppliers(signal),
    ]);
    overview.value = { positions: funds.accounts, purchases, suppliers: new Map(suppliers.map(item => [item.id, item.name])) };
  } catch (failure) {
    if (!lifetime.signal.aborted) error.value = failureMessage(failure);
  }
}

function start(entry) {
  router.push(entry === 'purchase'
    ? { path: '/workspace/payables', query: { entry: 'purchase' } }
    : { path: '/workspace/treasury', query: { entry } });
}

onMounted(load);
onBeforeUnmount(() => lifetime.abort());
</script>

<template>
  <div class="f-page f-section-overview">
    <header class="f-page-head">
      <div><span class="f-eyebrow">{{ tr('PASO A PASO', 'STEP BY STEP') }}</span>
        <h1>{{ tr('Inicio', 'Home') }}</h1>
        <p>{{ tr('Consulta tu dinero y tus pagos pendientes.', 'Check your money and outstanding payments.') }}</p></div>
      <div class="f-head-actions"><div class="f-currency" :aria-label="tr('Moneda de visualización', 'Display currency')">
        <button v-for="code in CURRENCIES" :key="code" :class="{ active: currency === code }"
          :aria-pressed="currency === code" @click="currency = code">{{ code }}</button>
      </div></div>
    </header>
    <FinanceStartActions :can-write="canWrite" payable-only @entry="start" />
    <div v-if="error" class="f-error" role="alert">{{ error }} <Button :label="tr('Reintentar', 'Retry')" @click="load" /></div>
    <p v-else-if="!overview" role="status" class="f-loading">{{ tr('Cargando tu negocio…', 'Loading your business…') }}</p>
    <template v-else>
      <FinanceBalanceHero :currency="currency" :cash="cash" history-path="/workspace/treasury" payable-only>
        <details class="f-owner-explanation">
          <summary>{{ tr('¿Todo este dinero me pertenece?', 'Does all this money belong to me?') }}</summary>
          <p>{{ tr('El titular de una cuenta y el dueño de sus fondos pueden ser diferentes.', 'The account holder and the owner of its funds may be different.') }}</p>
          <RouterLink to="/workspace/business">{{ tr('Ver de quién es', 'See whose money it is') }} →</RouterLink>
        </details>
      </FinanceBalanceHero>
      <div class="f-kpi-grid f-kpi-two">
        <article class="f-card f-kpi"><span class="f-kpi-icon teal"><i class="pi pi-wallet" aria-hidden="true"></i></span>
          <span>{{ tr('Fondos sin asignar', 'Unassigned funds') }}</span><strong>{{ money(unassigned) }}</strong>
          <small>{{ tr('Dinero pendiente de clasificar', 'Money awaiting classification') }}</small></article>
        <article class="f-card f-kpi"><span class="f-kpi-icon amber"><i class="pi pi-arrow-up-right" aria-hidden="true"></i></span>
          <span>{{ tr('Debo', 'I owe') }}</span><strong>{{ money(due) }}</strong>
          <small>{{ tr('Pagos pendientes a proveedores', 'Outstanding supplier payments') }}</small></article>
      </div>
      <article class="f-card">
        <div class="f-section-heading"><div><h2>{{ tr('Próximos compromisos', 'Upcoming commitments') }}</h2>
          <p>{{ tr('Primero los que vencen antes', 'Soonest due first') }}</p></div>
          <RouterLink to="/workspace/payables" class="f-text-link">{{ tr('Ver todos', 'View all') }}</RouterLink>
        </div>
        <div v-for="item in upcoming" :key="item.id" class="f-compact-row">
          <span class="f-date-tile">{{ item.dueOn.slice(8) }}<small>{{ item.dueOn.slice(5, 7) }}</small></span>
          <span><strong>{{ item.reference }}</strong><small>{{ overview.suppliers.get(item.supplierId) }}</small></span>
          <span class="f-compact-amount"><strong>{{ money(toCents(item.balance)) }}</strong><small class="f-warning">{{ tr('Por pagar', 'Payable') }}</small></span>
        </div>
        <p v-if="!upcoming.length" class="f-empty">{{ tr('No hay obligaciones pendientes en esta moneda.', 'No outstanding obligations in this currency.') }}</p>
      </article>
    </template>
  </div>
</template>
