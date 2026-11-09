<script setup>
import { ref } from 'vue';
import Button from 'primevue/button';
import { tr } from '../../../finance/copy.js';
import { useAction } from '../../../shared/application/use-action.js';
import { downloadFile } from '../../../shared/presentation/download.js';
import { validateFile } from '../domain/attachments.js';
import { t } from '../../../i18n/index.js';

const props = defineProps({ label: String, request: Function, canWrite: Boolean });
const selected = ref(null);
const { busy, error, notice, run } = useAction();

function download() {
  return run(async () => {
    const blob = await props.request();
    const extension = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' }[blob.type] ?? 'bin';
    downloadFile(blob, props.label + '.' + extension);
  });
}
function upload(event) {
  return run(async () => {
    const issue = validateFile(selected.value);
    if (issue) throw new Error(t(issue));
    await props.request(selected.value);
    selected.value = null;
    event.target.reset();
  }, tr('Archivo guardado.', 'File saved.'));
}
</script>

<template>
  <details>
    <summary>{{ label }}</summary>
    <div class="connected-inline">
      <Button type="button" severity="secondary" :disabled="busy" :label="tr('Descargar', 'Download')" @click="download" />
      <form v-if="canWrite" class="connected-inline" @submit.prevent="upload">
        <label>{{ tr('Archivo', 'File') }}
          <input type="file" accept=".pdf,.jpg,.jpeg,.png" required @change="selected = $event.target.files[0]" />
        </label>
        <Button type="submit" :disabled="busy || !selected" :label="tr('Adjuntar', 'Attach')" />
      </form>
    </div>
    <p v-if="error" role="alert">{{ error }}</p>
    <p v-if="notice" role="status">{{ notice }}</p>
  </details>
</template>
