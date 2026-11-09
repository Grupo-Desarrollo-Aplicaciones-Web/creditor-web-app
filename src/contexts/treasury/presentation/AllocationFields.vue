<script setup>
import { tr } from '../../../finance/copy.js';
const rows = defineModel({ type: Array, required: true });
defineProps({ parties: Array, projects: Array });
function add() {
  rows.value.push({ key: crypto.randomUUID(), ownerId: '', responsibleId: '', projectId: '', amount: '' });
}
</script>

<template>
  <fieldset class="connected-allocations">
    <legend>{{ tr('Asignaciones de fondos', 'Fund allocations') }}</legend>
    <div v-for="(row, index) in rows" :key="row.key" class="connected-grid connected-allocation">
      <label>{{ tr('Dueño económico', 'Economic owner') }}<select v-model="row.ownerId" required>
        <option value="" disabled>{{ tr('Selecciona', 'Choose') }}</option>
        <option v-for="party in parties" :key="party.id" :value="party.id">{{ party.name }}</option>
      </select></label>
      <label>{{ tr('Responsable', 'Responsible party') }}<select v-model="row.responsibleId" required>
        <option value="" disabled>{{ tr('Selecciona', 'Choose') }}</option>
        <option v-for="party in parties" :key="party.id" :value="party.id">{{ party.name }}</option>
      </select></label>
      <label>{{ tr('Proyecto', 'Project') }}<select v-model="row.projectId">
        <option value="">{{ tr('Sin proyecto', 'No project') }}</option>
        <option v-for="project in projects" :key="project.id" :value="project.id">{{ project.name }}</option>
      </select></label>
      <label>{{ tr('Importe asignado', 'Allocated amount') }}
        <input v-model="row.amount" required type="number" min="0.01" max="9999999.99" step="0.01" />
      </label>
      <button type="button" class="connected-link" @click="rows.splice(index, 1)">{{ tr('Quitar asignación', 'Remove allocation') }}</button>
    </div>
    <button type="button" class="connected-link" :disabled="!parties.length" @click="add">{{ tr('Añadir asignación', 'Add allocation') }}</button>
  </fieldset>
</template>
