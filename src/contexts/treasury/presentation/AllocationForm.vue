<script setup>
import { ref } from 'vue';
import Button from 'primevue/button';
import { tr } from '../../../i18n/index.js';
import AllocationFields from './AllocationFields.vue';

const props = defineProps({ parties: Array, projects: Array, busy: Boolean, save: Function });
const rows = ref([]);
async function submit() {
  const allocations = rows.value.map(({ ownerId, responsibleId, projectId, amount }) => ({
    ownerId, responsibleId, projectId: projectId || null, amount: Number(amount),
  }));
  if (await props.save(allocations)) rows.value = [];
}
</script>

<template>
  <details>
    <summary>{{ tr('Clasificar remanente', 'Classify remaining funds') }}</summary>
    <form class="f-connected-form" @submit.prevent="submit">
      <AllocationFields v-model="rows" :parties="parties" :projects="projects" />
      <Button type="submit" :disabled="busy || !rows.length" :label="tr('Guardar asignaciones', 'Save allocations')" />
    </form>
  </details>
</template>
