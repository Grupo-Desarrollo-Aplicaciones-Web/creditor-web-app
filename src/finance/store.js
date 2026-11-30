import { reactive, readonly, ref } from 'vue';
import { createFakeApi } from '../demo/infrastructure/fake-api.js';

export const demoRole = ref('Owner');
export const memoryMode = ref(false);
let storage;
try { storage = window.localStorage; const probe = 'creditor.finance.probe'; storage.setItem(probe, '1'); storage.removeItem(probe); }
catch { const map = new Map(); storage = { getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, v) }; memoryMode.value = true; }
const lock = fn => navigator.locks?.request ? navigator.locks.request('creditor-finance-demo-write', fn) : fn();
export const financeApi = createFakeApi({ storage, getRole: () => demoRole.value, lock });
const state = reactive({ data: null, revision: 0, loading: true, error: null, busy: false, notice: null });
let loadingPromise;
export async function refreshFinance() {
  state.loading = true; state.error = null;
  try { const response = await financeApi.getWorkspace(); state.data = response.data; state.revision = response.revision; }
  catch (error) { state.error = error.code || 'storage'; }
  finally { state.loading = false; }
}
export async function perform(name, payload, requestId = crypto.randomUUID()) {
  state.busy = true;
  try {
    const response = await financeApi.command(name, payload, requestId);
    state.data = response.data; state.revision = response.revision; state.notice = 'saved'; return response.result;
  } finally { state.busy = false; }
}
export async function resetFinance() {
  state.busy = true;
  try { const response = await financeApi.reset(); state.data = response.data; state.revision = response.revision; state.error = null; state.notice = 'reset'; }
  finally { state.busy = false; }
}
export function useFinance() {
  if (!loadingPromise) loadingPromise = refreshFinance();
  return { state: readonly(state), refresh: refreshFinance, perform, reset: resetFinance, dismiss: () => { state.notice = null; } };
}
if (typeof window !== 'undefined') window.addEventListener('storage', event => { if (event.key === 'creditor.finance.demo.v1') refreshFinance(); });
