<script setup>
import { reactive, ref } from 'vue';
import Button from 'primevue/button';
import { tr } from '../../../i18n/index.js';
import { businessToday } from '../../../shared/domain/dates.js';
import AllocationFields from './AllocationFields.vue';

const props = defineProps({ account: Object, parties: Array, projects: Array, busy: Boolean, save: Function, initialDirection: { type: String, default: 'in' } });
const draft = reactive({ direction: props.initialDirection, kind: props.initialDirection === 'out' ? 'expense' : 'income', amount: '', reference: '', description: '',
  bookedOn: businessToday(), counterpartyId: props.account.holderId });
const allocations = ref([]);

async function submit() {
  const recorded = await props.save({
    ...draft, amount: Number(draft.amount),
    allocations: allocations.value.map(({ ownerId, responsibleId, projectId, amount }) => ({
      ownerId, responsibleId, projectId: projectId || null, amount: Number(amount),
    })),
  });
  if (recorded) {
    Object.assign(draft, { amount: '', reference: '', description: '' });
    allocations.value = [];
  }
}
</script>

<template>
  <form class="f-connected-form" @submit.prevent="submit">
    <div class="f-connected-grid">
      <label>{{ tr('Dirección', 'Direction') }}<select v-model="draft.direction" @change="draft.kind = draft.direction === 'in' ? 'income' : 'expense'">
        <option value="in">{{ tr('Ingreso', 'Inflow') }}</option><option value="out">{{ tr('Salida', 'Outflow') }}</option>
      </select></label>
      <label>{{ tr('Tipo de movimiento', 'Movement type') }}<select v-model="draft.kind">
        <template v-if="draft.direction === 'in'">
          <option value="income">{{ tr('Ingreso', 'Income') }}</option>
          <option value="opening">{{ tr('Apertura', 'Opening balance') }}</option>
          <option value="thirdParty">{{ tr('Fondos de terceros', 'Third-party funds') }}</option>
        </template>
        <option v-else value="expense">{{ tr('Gasto', 'Expense') }}</option>
        <option value="unclassified">{{ tr('Sin clasificar', 'Unclassified') }}</option>
      </select></label>
      <label>{{ tr('Importe del movimiento', 'Movement amount') }} ({{ account.currency }})
        <input v-model="draft.amount" required type="number" min="0.01" max="9999999.99" step="0.01" />
      </label>
      <label>{{ tr('Fecha del movimiento', 'Movement date') }}<input v-model="draft.bookedOn" required type="date" min="2000-01-01" :max="businessToday()" /></label>
      <label>{{ tr('Contraparte', 'Counterparty') }}<select v-model="draft.counterpartyId" required>
        <option v-for="party in parties" :key="party.id" :value="party.id">{{ party.name }}</option>
      </select></label>
      <label>{{ tr('Referencia del movimiento', 'Movement reference') }}<input v-model.trim="draft.reference" required minlength="2" maxlength="80" /></label>
    </div>
    <label>{{ tr('Descripción del movimiento', 'Movement description') }}<input v-model.trim="draft.description" required minlength="3" maxlength="200" /></label>
    <AllocationFields v-model="allocations" :parties="parties" :projects="projects" />
    <Button type="submit" :disabled="busy" :label="tr('Guardar movimiento', 'Save movement')" />
  </form>
</template>
