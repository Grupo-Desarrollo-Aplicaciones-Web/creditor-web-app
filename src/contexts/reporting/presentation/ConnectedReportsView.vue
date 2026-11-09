<script setup>
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue';
import Button from 'primevue/button';
import { tr } from '../../../i18n/index.js';
import FinanceReports from '../../../finance/FinanceReports.vue';
import { http } from '../../identity/application/session.js';
import { createTreasuryApi } from '../../treasury/infrastructure/treasury-api.js';
import { failureMessage } from '../../../shared/application/use-action.js';
import { loadLedgerStatement } from '../application/ledger-statement.js';

const treasury = createTreasuryApi(http);
const lifetime = new AbortController();
const data = shallowRef(null);
const error = ref('');

async function load() {
  error.value = '';
  try { data.value = await loadLedgerStatement(treasury, lifetime.signal); }
  catch (failure) {
    if (!lifetime.signal.aborted) error.value = failureMessage(failure);
  }
}

onMounted(load);
onBeforeUnmount(() => lifetime.abort());
</script>

<template>
  <div class="f-page f-section-reports">
    <header class="f-page-head"><div>
      <span class="f-eyebrow">{{ tr('PASO A PASO', 'STEP BY STEP') }}</span>
      <h1>{{ tr('Informes y estados de cuenta', 'Reports and statements') }}</h1>
      <p>{{ tr('Consulta tus registros por cuenta, periodo y dueño.', 'Review your records by account, period and owner.') }}</p>
    </div></header>
    <div v-if="error" class="f-error" role="alert">{{ error }} <Button :label="tr('Reintentar', 'Retry')" @click="load" /></div>
    <p v-else-if="!data" role="status" class="f-loading">{{ tr('Cargando informes…', 'Loading reports…') }}</p>
    <article v-else-if="!data.accounts.length" class="f-card f-empty">
      {{ tr('Agrega una cuenta para preparar su estado.', 'Add an account to prepare its statement.') }}
      <RouterLink to="/workspace/treasury" class="f-text-link">{{ tr('Ir a Mi dinero', 'Go to My money') }}</RouterLink>
    </article>
    <FinanceReports v-else :data="data" connected />
  </div>
</template>
