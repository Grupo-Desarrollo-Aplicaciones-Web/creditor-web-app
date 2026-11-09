import { onBeforeUnmount, ref, shallowRef } from 'vue';
import { failureMessage } from '../../../shared/application/use-action.js';

export function usePayables(api) {
  const suppliers = shallowRef([]);
  const purchases = shallowRef([]);
  const payments = shallowRef([]);
  const purchase = shallowRef(null);
  const error = ref('');
  const loading = ref(true);
  const historyLoading = ref(false);
  const lifetime = new AbortController();
  let historyRequest;
  onBeforeUnmount(() => {
    lifetime.abort();
    historyRequest?.abort();
  });

  async function open(item) {
    historyRequest?.abort();
    historyRequest = new AbortController();
    const { signal } = historyRequest;
    purchase.value = item;
    payments.value = [];
    historyLoading.value = true;
    error.value = '';
    try {
      const history = await api.payments(item.id, signal);
      if (!signal.aborted) payments.value = history;
    } catch (failure) {
      if (!signal.aborted) error.value = failureMessage(failure);
    } finally {
      if (!signal.aborted) historyLoading.value = false;
    }
  }

  async function refresh(selected = purchase.value?.id) {
    loading.value = true;
    error.value = '';
    try {
      const [newSuppliers, newPurchases] = await Promise.all([
        api.suppliers(lifetime.signal), api.purchases(lifetime.signal),
      ]);
      if (lifetime.signal.aborted) return;
      suppliers.value = newSuppliers;
      purchases.value = newPurchases;
      const current = newPurchases.find(item => item.id === selected);
      if (current) await open(current);
    } catch (failure) {
      if (!lifetime.signal.aborted) error.value = failureMessage(failure);
    } finally {
      loading.value = false;
    }
  }

  return { suppliers, purchases, purchase, payments, error, loading, historyLoading, open, refresh };
}
