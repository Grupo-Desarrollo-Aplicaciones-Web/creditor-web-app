<script setup>
import { nextTick, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { locale, setLocale, tr } from '../i18n/index.js';
import { signOut, user } from '../contexts/identity/application/session.js';
import './connected.css';

const route = useRoute();
const router = useRouter();
const main = ref(null);
watch(() => route.path, async () => { await nextTick(); main.value?.focus(); });
const logo = import.meta.env.BASE_URL + 'favicon.svg';
watch(user, current => {
  if (!current && route.meta.requiresSession) router.replace('/workspace/sign-in');
});
watch(locale, language => { document.documentElement.lang = language; }, { immediate: true });
</script>

<template>
  <div class="connected-layout">
    <a class="skip-link" href="#workspace-main" @click.prevent="main?.focus()">{{ tr('Saltar al contenido', 'Skip to content') }}</a>
    <header class="connected-header">
      <RouterLink to="/workspace" class="connected-brand"><img :src="logo" alt="" />CREDITOR</RouterLink>
      <nav v-if="user" :aria-label="tr('Espacio de trabajo', 'Workspace')">
        <RouterLink to="/workspace">{{ tr('Cuentas por pagar', 'Accounts payable') }}</RouterLink>
        <RouterLink to="/workspace/treasury">{{ tr('Tesorería', 'Treasury') }}</RouterLink>
      </nav>
      <label>{{ tr('Idioma', 'Language') }}
        <select :value="locale" @change="setLocale($event.target.value)">
          <option value="en-US">English</option>
          <option value="es-419">Español</option>
        </select>
      </label>
      <button v-if="user" type="button" class="connected-link" @click="signOut">{{ tr('Cerrar sesión', 'Sign out') }}</button>
    </header>
    <main ref="main" id="workspace-main" tabindex="-1">
      <p v-if="user" class="connected-user">{{ user.name }} · {{ user.role }}</p>
      <RouterView :key="user?.id ?? 'anonymous'" />
    </main>
    <footer class="connected-footer">
      <RouterLink to="/finance/overview">{{ tr('Demo de práctica', 'Practice demo') }}</RouterLink>
      <RouterLink to="/workspace/terms">{{ tr('Términos', 'Terms') }}</RouterLink>
      <RouterLink to="/workspace/privacy">{{ tr('Privacidad', 'Privacy') }}</RouterLink>
    </footer>
  </div>
</template>
