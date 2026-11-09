import { ref } from 'vue';
import { tr } from '../../finance/copy.js';

export function failureMessage(failure) {
  if (!failure.status && failure.code === 'network_error') {
    return tr('No se pudo conectar con CREDITOR.', 'Could not reach CREDITOR.');
  }
  return [failure.message, ...Object.values(failure.fields ?? {}).flat()].filter(Boolean).join(' ');
}

export function useAction() {
  const busy = ref(false);
  const error = ref('');
  const notice = ref('');

  async function run(operation, success) {
    if (busy.value) return false;
    busy.value = true;
    error.value = '';
    notice.value = '';
    try {
      await operation();
      if (success) notice.value = success;
      return true;
    } catch (failure) {
      error.value = failureMessage(failure);
      return false;
    } finally {
      busy.value = false;
    }
  }

  return { busy, error, notice, run };
}
