import { onBeforeUnmount, ref, shallowRef } from 'vue';
import { failureMessage } from '../../../shared/application/use-action.js';

export function useLoans(api) {
  const loans = shallowRef([]);
  const detail = shallowRef(null);
  const loading = ref(true);
  const detailLoading = ref(false);
  const error = ref('');
  const lifetime = new AbortController();
  let detailRequest;
  onBeforeUnmount(() => { lifetime.abort(); detailRequest?.abort(); });

  async function open(id) {
    detailRequest?.abort();
    detailRequest = new AbortController();
    const { signal } = detailRequest;
    detail.value = null;
    detailLoading.value = true;
    error.value = '';
    try {
      const result = await api.detail(id, signal);
      if (!signal.aborted) detail.value = result;
    } catch (failure) {
      if (!signal.aborted) error.value = failureMessage(failure);
    } finally {
      if (!signal.aborted) detailLoading.value = false;
    }
  }

  async function refresh(selected = detail.value?.loan.id) {
    loading.value = true;
    error.value = '';
    try {
      const result = await api.list(lifetime.signal);
      if (lifetime.signal.aborted) return;
      loans.value = result;
      if (selected) await open(selected);
    } catch (failure) {
      if (!lifetime.signal.aborted) error.value = failureMessage(failure);
    } finally {
      if (!lifetime.signal.aborted) loading.value = false;
    }
  }

  return { loans, detail, loading, detailLoading, error, open, refresh };
}
