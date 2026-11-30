import { onBeforeUnmount, ref, shallowRef } from 'vue';
import { failureMessage } from '../../../shared/application/use-action.js';

export function usePayables(api) {
  const suppliers = shallowRef([]);
  const purchases = shallowRef([]);
  const summary = shallowRef(null);
  const appliedFilters = shallowRef({});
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

  async function refresh(selected = purchase.value?.id, filters = appliedFilters.value) {
    loading.value = true;
    error.value = '';
    try {
      const { signal } = lifetime;
      const [newSuppliers, newPurchases, newSummary] = await Promise.all([
        api.suppliers(signal), api.purchases(signal, filters), api.summary(filters, signal),
      ]);
      const current = selected
        ? newPurchases.find(item => item.id === selected) ?? await api.purchase(selected, signal)
        : null;
      if (lifetime.signal.aborted) return;
      suppliers.value = newSuppliers;
      purchases.value = newPurchases;
      summary.value = newSummary;
      appliedFilters.value = { ...filters };
      if (current) await open(current);
      else {
        historyRequest?.abort();
        purchase.value = null;
        payments.value = [];
        historyLoading.value = false;
      }
    } catch (failure) {
      if (!lifetime.signal.aborted) error.value = failureMessage(failure);
    } finally {
      loading.value = false;
    }
  }

  return { suppliers, purchases, purchase, payments, summary, appliedFilters, error, loading, historyLoading, open, refresh };
}
