<script setup>
import { computed, nextTick, onMounted, reactive, shallowRef } from 'vue';
import { useRoute } from 'vue-router';
import Button from 'primevue/button';
import { tr, formatDate, formatMoney } from '../../../i18n/index.js';
import { toCents } from '../../../shared/domain/amounts.js';
import { useAction } from '../../../shared/application/use-action.js';
import { canWrite, http } from '../../identity/application/session.js';
import { createTreasuryApi } from '../infrastructure/treasury-api.js';
import { createTreasuryCommand, useTreasury } from '../application/use-treasury.js';
import TreasuryMovementForm from './TreasuryMovementForm.vue';
import AllocationForm from './AllocationForm.vue';

const props = defineProps({ section: { type: String, default: 'money' } });
const route = useRoute();
const isBusiness = computed(() => props.section === 'business');
const initialDirection = computed(() => route.query.entry === 'out' ? 'out' : 'in');
const api = createTreasuryApi(http);
const { parties, accounts, funds, projects, movements, accountId, loading, loadingMovements, error, selectAccount, refresh } = useTreasury(api);
const action = useAction();
const { busy, notice, error: actionError } = action;
const withRequestId = createTreasuryCommand();
const party = reactive({ name: '', type: 'person' });
const account = reactive({ name: '', currency: 'PEN', holderId: '', kind: 'cash', ending: '' });
const project = reactive({ name: '', ownerId: '', responsibleId: '', currency: 'PEN', budgetAmount: '' });
const summary = shallowRef(null);
const selected = computed(() => accounts.value.find(item => item.id === accountId.value));
const position = computed(() => funds.value.find(item => item.accountId === accountId.value));
const partyNames = computed(() => new Map(parties.value.map(item => [item.id, item.name])));
const money = (amount, currency) => formatMoney(toCents(amount), currency);

async function saveParty() {
  if (await action.run(async () => {
    const created = await api.registerParty({ ...party });
    party.name = '';
    account.holderId ||= created.id;
  }, tr('Parte registrada.', 'Party registered.'))) await refresh();
}
async function saveAccount() {
  let id;
  if (await action.run(async () => {
    const created = await api.registerAccount({ ...account });
    id = created.id;
    account.name = '';
  }, tr('Cuenta registrada.', 'Account registered.'))) await refresh(id);
}
async function saveProject() {
  if (await action.run(async () => {
    await api.registerProject({ ...project, budgetAmount: project.budgetAmount === '' ? null : Number(project.budgetAmount) });
    project.name = '';
    project.budgetAmount = '';
  }, tr('Proyecto registrado.', 'Project registered.'))) await refresh();
}
async function saveMovement(payload) {
  const id = accountId.value;
  const saved = await action.run(() => withRequestId(['movement', id], payload, request => api.recordMovement(id, request)),
    tr('Movimiento guardado.', 'Movement saved.'));
  if (saved) {
    summary.value = null;
    await refresh(id);
  }
  return saved;
}
async function classify(movementId, allocations) {
  const id = accountId.value;
  const saved = await action.run(() => withRequestId(['allocation', id, movementId], { allocations },
    request => api.appendAllocations(id, movementId, request)), tr('Asignaciones guardadas.', 'Allocations saved.'));
  if (saved) {
    summary.value = null;
    await refresh(id);
  }
  return saved;
}
function openProject(id) {
  return action.run(async () => { summary.value = await api.projectSummary(id); });
}

onMounted(async () => {
  await refresh();
  if (['in', 'out'].includes(route.query.entry)) {
    await nextTick();
    document.getElementById(selected.value ? 'record-movement' : 'register-account')?.focus();
  }
});
</script>

<template>
  <div class="f-page f-connected-page f-connected-stack">
    <header class="f-page-head"><div><span class="f-eyebrow">{{ tr('PASO A PASO', 'STEP BY STEP') }}</span>
      <h1>{{ isBusiness ? tr('Mi negocio', 'My business') : tr('Entradas y salidas', 'Money in and out') }}</h1>
      <p>{{ isBusiness ? tr('Organiza personas, trabajos y fondos.', 'Organize people, projects and funds.') : tr('Registra lo que entra o sale y revisa tus saldos.', 'Record money in or out and check your balances.') }}</p></div>
      <Button severity="secondary" :label="tr('Actualizar', 'Refresh')" :disabled="busy || loading" @click="refresh()" />
    </header>
  <p v-if="loading" role="status">{{ tr('Cargando tesorería…', 'Loading treasury…') }}</p>
  <p v-if="error" class="f-error" role="alert">{{ error }}</p>
  <p v-if="actionError" class="f-error" role="alert">{{ actionError }}</p>
  <p v-if="notice" class="f-success" role="status">{{ notice }}</p>

  <div v-if="canWrite" class="f-connected-grid">
    <section v-if="isBusiness" class="f-card">
        <h2>{{ tr('Registrar persona o empresa', 'Register person or company') }}</h2>
      <form class="f-connected-form" @submit.prevent="saveParty">
        <label>{{ tr('Nombre de la parte', 'Party name') }}<input v-model.trim="party.name" required minlength="2" maxlength="120" /></label>
        <label>{{ tr('Tipo de parte', 'Party type') }}<select v-model="party.type">
          <option value="person">{{ tr('Persona', 'Person') }}</option><option value="company">{{ tr('Empresa', 'Company') }}</option>
        </select></label>
        <Button type="submit" :disabled="busy || loading" :label="tr('Guardar parte', 'Save party')" />
      </form>
    </section>
    <section v-if="!isBusiness" class="f-card">
        <h2 id="register-account" tabindex="-1">{{ tr('Registrar cuenta', 'Register account') }}</h2>
        <p v-if="!parties.length && !loading">{{ tr('Primero registra a la persona o empresa titular.', 'First register the person or company that holds the account.') }} <RouterLink to="/workspace/business" class="f-text-link">{{ tr('Ir a Mi negocio', 'Go to My business') }}</RouterLink></p>
      <form class="f-connected-form" @submit.prevent="saveAccount">
        <label>{{ tr('Nombre de cuenta', 'Account name') }}<input v-model.trim="account.name" required minlength="2" maxlength="120" /></label>
        <label>{{ tr('Titular', 'Holder') }}<select v-model="account.holderId" required>
          <option value="" disabled>{{ tr('Elige un titular', 'Choose a holder') }}</option>
          <option v-for="item in parties" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select></label>
        <label>{{ tr('Moneda de cuenta', 'Account currency') }}<select v-model="account.currency"><option>PEN</option><option>USD</option></select></label>
        <label>{{ tr('Tipo de cuenta', 'Account type') }}<select v-model="account.kind">
          <option value="cash">{{ tr('Caja', 'Cash') }}</option><option value="bank">{{ tr('Banco', 'Bank') }}</option>
        </select></label>
        <label>{{ tr('Últimos dígitos (opcional)', 'Last digits (optional)') }}<input v-model="account.ending" inputmode="numeric" pattern="[0-9]{0,4}" maxlength="4" /></label>
        <Button type="submit" :disabled="busy || loading || !parties.length" :label="tr('Guardar cuenta', 'Save account')" />
      </form>
    </section>
    <section v-if="isBusiness" class="f-card">
        <h2>{{ tr('Registrar proyecto', 'Register project') }}</h2>
      <form class="f-connected-form" @submit.prevent="saveProject">
        <label>{{ tr('Nombre del proyecto', 'Project name') }}<input v-model.trim="project.name" required minlength="2" maxlength="120" /></label>
        <label>{{ tr('Dueño del proyecto', 'Project owner') }}<select v-model="project.ownerId" required>
          <option value="" disabled>{{ tr('Elige un dueño', 'Choose an owner') }}</option>
          <option v-for="item in parties" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select></label>
        <label>{{ tr('Responsable del proyecto', 'Project lead') }}<select v-model="project.responsibleId" required>
          <option value="" disabled>{{ tr('Elige un responsable', 'Choose a lead') }}</option>
          <option v-for="item in parties" :key="item.id" :value="item.id">{{ item.name }}</option>
        </select></label>
        <label>{{ tr('Moneda del proyecto', 'Project currency') }}<select v-model="project.currency"><option>PEN</option><option>USD</option></select></label>
        <label>{{ tr('Presupuesto (opcional)', 'Budget (optional)') }}<input v-model="project.budgetAmount" type="number" min="0.01" max="9999999.99" step="0.01" /></label>
        <Button type="submit" :disabled="busy || loading || !parties.length" :label="tr('Guardar proyecto', 'Save project')" />
      </form>
    </section>
  </div>

  <section class="f-card">
    <h2>{{ tr('Cuentas y fondos', 'Accounts and funds') }}</h2>
    <p v-if="!accounts.length && !loading">{{ tr('Aún no hay cuentas.', 'There are no accounts yet.') }}</p>
    <label v-if="accounts.length" class="f-connected-picker">{{ tr('Cuenta activa', 'Active account') }}
      <select :value="accountId" :disabled="busy || loading" @change="selectAccount($event.target.value)">
        <option v-for="item in accounts" :key="item.id" :value="item.id">{{ item.name }} ({{ item.currency }})</option>
      </select>
    </label>
    <dl v-if="selected && position" class="f-mini-list">
      <div><dt>{{ tr('Saldo de cuenta', 'Account balance') }}</dt><dd data-testid="cash-balance">{{ money(position.cashBalance, selected.currency) }}</dd></div>
      <div><dt>{{ tr('Saldo sin asignar', 'Unassigned balance') }}</dt><dd data-testid="unassigned-balance">{{ money(position.unassignedBalance, selected.currency) }}</dd></div>
      <div v-for="owner in position.owners" :key="owner.ownerId"><dt>{{ partyNames.get(owner.ownerId) }}</dt><dd>{{ money(owner.balance, selected.currency) }}</dd></div>
    </dl>
  </section>

  <section v-if="!isBusiness && canWrite && selected" class="f-card">
    <h2 id="record-movement" tabindex="-1">{{ tr('Registrar movimiento', 'Record movement') }}</h2>
    <TreasuryMovementForm :key="selected.id + initialDirection" :account="selected" :initial-direction="initialDirection" :parties="parties" :projects="projects"
      :busy="busy || loading || loadingMovements" :save="saveMovement" />
  </section>

  <section v-if="!isBusiness && selected" class="f-card">
    <h2>{{ tr('Historial de movimientos', 'Movement history') }}</h2>
    <p v-if="loadingMovements" role="status">{{ tr('Cargando movimientos…', 'Loading movements…') }}</p>
    <p v-else-if="!movements.length">{{ tr('Aún no hay movimientos.', 'There are no movements yet.') }}</p>
    <ul v-else>
      <li v-for="movement in movements" :key="movement.id">
        <strong>{{ movement.reference }}</strong> · {{ money(movement.signedAmount, selected.currency) }} · {{ formatDate(movement.bookedOn) }}
        <p>{{ movement.description }}</p>
        <AllocationForm v-if="canWrite && movement.unassignedAmount > 0" :parties="parties" :projects="projects"
          :busy="busy || loading || loadingMovements" :save="allocations => classify(movement.id, allocations)" />
      </li>
    </ul>
  </section>

  <section v-if="isBusiness && projects.length" class="f-card">
    <h2>{{ tr('Resumen por proyecto', 'Project summary') }}</h2>
    <div class="f-connected-inline">
      <Button v-for="item in projects" :key="item.id" severity="secondary" :label="item.name" :disabled="busy" @click="openProject(item.id)" />
    </div>
    <div v-if="summary">
      <h3>{{ summary.project.name }}</h3>
      <p v-if="summary.project.budgetAmount !== null">{{ tr('Presupuesto', 'Budget') }} {{ money(summary.project.budgetAmount, summary.project.currency) }}</p>
      <p v-for="item in summary.currencies" :key="item.currency">{{ item.currency }} · {{ tr('Neto registrado', 'Recorded net') }} {{ money(item.net, item.currency) }}</p>
    </div>
  </section>
  </div>
</template>
