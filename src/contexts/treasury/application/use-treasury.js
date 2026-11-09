import { onBeforeUnmount, ref, shallowRef } from 'vue';
import { failureMessage } from '../../../shared/application/use-action.js';

export function useTreasury(api) {
  const parties = shallowRef([]);
  const accounts = shallowRef([]);
  const funds = shallowRef([]);
  const projects = shallowRef([]);
  const movements = shallowRef([]);
  const accountId = ref('');
  const loading = ref(true);
  const loadingMovements = ref(false);
  const error = ref('');
  const lifetime = new AbortController();
  let movementRequest;
  onBeforeUnmount(() => {
    lifetime.abort();
    movementRequest?.abort();
  });

  async function selectAccount(id) {
    movementRequest?.abort();
    movementRequest = new AbortController();
    const { signal } = movementRequest;
    accountId.value = id;
    movements.value = [];
    error.value = '';
    loadingMovements.value = Boolean(id);
    if (!id) return;
    try {
      const history = await api.movements(id, signal);
      if (!signal.aborted) movements.value = history;
    } catch (failure) {
      if (!signal.aborted) error.value = failureMessage(failure);
    } finally {
      if (!signal.aborted) loadingMovements.value = false;
    }
  }

  async function refresh(preferredId = accountId.value) {
    loading.value = true;
    error.value = '';
    try {
      const [newParties, newAccounts, positions, newProjects] = await Promise.all([
        api.parties(lifetime.signal), api.accounts(lifetime.signal), api.funds(lifetime.signal), api.projects(lifetime.signal),
      ]);
      if (lifetime.signal.aborted) return;
      parties.value = newParties;
      accounts.value = newAccounts;
      funds.value = positions.accounts;
      projects.value = newProjects;
      await selectAccount(newAccounts.some(account => account.id === preferredId) ? preferredId : newAccounts[0]?.id ?? '');
    } catch (failure) {
      if (!lifetime.signal.aborted) error.value = failureMessage(failure);
    } finally {
      loading.value = false;
    }
  }

  return { parties, accounts, funds, projects, movements, accountId, loading, loadingMovements, error, selectAccount, refresh };
}

// Preserve the ID when a command is retried unchanged after an interrupted response.
export function createTreasuryCommand() {
  const pending = new Map();
  return async (scope, payload, send) => {
    const key = JSON.stringify([scope, payload]);
    const requestId = pending.get(key) ?? crypto.randomUUID();
    pending.set(key, requestId);
    const result = await send({ ...payload, requestId });
    pending.delete(key);
    return result;
  };
}
