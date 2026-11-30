import { computed, shallowRef } from 'vue';
import { locale } from '../../../i18n/index.js';
import { createHttpClient } from '../../../shared/infrastructure/http.js';
import { createIdentityApi } from '../infrastructure/identity-api.js';

const session = shallowRef(null);
let expiry;
export const connected = Boolean(import.meta.env.VITE_API_BASE_URL?.trim());
export const user = computed(() => session.value?.user ?? null);
export const canWrite = computed(() => ['Owner', 'FinanceAdmin'].includes(user.value?.role));

export function signOut() {
  clearTimeout(expiry);
  session.value = null;
}

export const http = connected ? createHttpClient({
  baseUrl: import.meta.env.VITE_API_BASE_URL.trim(),
  language: () => locale.value,
  token: () => session.value?.accessToken,
  unauthorized: rejected => { if (session.value?.accessToken === rejected) signOut(); },
}) : null;

export async function signIn(action, form) {
  const identity = createIdentityApi(http);
  const next = await identity[action](form);
  signOut();
  session.value = next;
  expiry = setTimeout(signOut, Math.max(0, Date.parse(next.expiresAt) - Date.now()));
}
