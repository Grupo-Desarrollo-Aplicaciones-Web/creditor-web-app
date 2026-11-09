<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { locale, setLocale, tr } from './i18n/index.js';
import { navigation, taskGroups, groupForSection } from './finance/copy.js';
import { demoRole, memoryMode } from './finance/store.js';
import { connected, signOut, user } from './contexts/identity/application/session.js';
import './finance/finance.css';
import './connected/connected.css';

const logoUrl = import.meta.env.BASE_URL + 'favicon.svg';
const route = useRoute();
const router = useRouter();
const menuOpen = ref(false);
const sidebar = ref(null);
const main = ref(null);
const isWorkspace = computed(() => Boolean(route.meta.connected));
const authenticated = computed(() => isWorkspace.value && Boolean(user.value));
const section = computed(() => route.meta.financeSection ?? route.params.section);
const current = computed(() => navigation.find(item => item[0] === section.value));
const currentGroup = computed(() => groupForSection(section.value));
const title = computed(() => current.value ? tr(current.value[2], current.value[3])
  : route.name === 'sign-in' ? tr('Iniciar sesión', 'Sign in') : 'CREDITOR');
const initials = computed(() => user.value?.name.trim().split(/\s+/).slice(0, 2)
  .map(part => part[0]).join('').toUpperCase());
const workspaceRoutes = {
  home: '/workspace', money: '/workspace/treasury', payments: '/workspace/payables',
  business: '/workspace/business', reports: '/workspace/reports',
};

function groupPath(group) {
  return authenticated.value ? workspaceRoutes[group.id] : '/finance/' + group.sections[0];
}

async function closeMenu() {
  menuOpen.value = false;
  await nextTick();
  document.getElementById('finance-menu')?.focus();
}

watch(menuOpen, async open => {
  if (open) {
    await nextTick();
    sidebar.value?.querySelector('a[aria-current="page"],a[href]')?.focus();
  }
});

function trapMenu(event) {
  if (!menuOpen.value) return;
  const items = [...sidebar.value.querySelectorAll('a[href],button:not([disabled])')]
    .filter(element => element.getClientRects().length);
  if (event.shiftKey && document.activeElement === items[0]) {
    event.preventDefault();
    items.at(-1)?.focus();
  } else if (!event.shiftKey && document.activeElement === items.at(-1)) {
    event.preventDefault();
    items[0]?.focus();
  }
}

let menuMedia;
function closeDesktopMenu() {
  if (!menuMedia.matches) menuOpen.value = false;
}
onMounted(() => {
  menuMedia = matchMedia('(max-width: 60rem)');
  menuMedia.addEventListener('change', closeDesktopMenu);
});
onBeforeUnmount(() => menuMedia?.removeEventListener('change', closeDesktopMenu));

watch(user, currentUser => {
  if (!currentUser && route.meta.requiresSession) router.replace('/workspace/sign-in');
});
watch([() => route.path, locale], async () => {
  menuOpen.value = false;
  document.documentElement.lang = locale.value;
  document.title = title.value + (isWorkspace.value ? ' · CREDITOR' : ' · CREDITOR Demo');
  await nextTick();
  main.value?.focus();
}, { immediate: true });
</script>

<template>
  <a class="skip-link" href="#finance-main" @click.prevent="main?.focus()">{{ tr('Saltar al contenido', 'Skip to content') }}</a>
  <div class="finance-app" :class="{ 'f-print-report': section === 'reports' }">
    <aside ref="sidebar" id="finance-navigation" class="f-sidebar" :class="{ 'f-is-open': menuOpen }"
      @keydown.esc="closeMenu" @keydown.tab="trapMenu">
      <div class="f-sidebar-brand-row">
        <RouterLink :to="authenticated ? '/workspace' : '/finance/overview'" class="f-brand" aria-label="CREDITOR">
          <img class="f-logo" :src="logoUrl" alt="" />
          <span>CREDITOR<small>{{ tr('FINANZAS CON CONTEXTO', 'FINANCE WITH CONTEXT') }}</small></span>
        </RouterLink>
        <button type="button" class="f-icon-button f-mobile-close" :aria-label="tr('Cerrar menú', 'Close menu')" @click="closeMenu">
          <i class="pi pi-times" aria-hidden="true"></i>
        </button>
      </div>
      <div class="f-workspace-label">
        <span>{{ authenticated ? initials : 'AS' }}</span>
        <div><strong>{{ authenticated ? user.name : 'Andes Studio' }}</strong>
          <small>{{ authenticated ? user.role : tr('Negocio de ejemplo', 'Example business') }}</small></div>
        <i class="pi pi-angle-down" aria-hidden="true"></i>
      </div>
      <span class="f-nav-caption">{{ tr('¿QUÉ QUIERES HACER?', 'WHAT WOULD YOU LIKE TO DO?') }}</span>
      <nav :aria-label="tr('Navegación principal', 'Main navigation')" class="f-task-navigation">
        <RouterLink v-for="group in taskGroups" :key="group.id" :to="groupPath(group)" class="f-nav-link"
          :class="{ 'f-nav-link--active': currentGroup?.id === group.id }"
          :aria-current="currentGroup?.id === group.id ? 'page' : undefined"
          :aria-label="tr(...group.label)" :aria-describedby="'task-hint-' + group.id">
          <i :class="'pi ' + group.icon" aria-hidden="true"></i>
          <span><strong>{{ tr(...group.label) }}</strong><small :id="'task-hint-' + group.id">{{ tr(...group.hint) }}</small></span>
        </RouterLink>
      </nav>
      <div class="f-sidebar-bottom">
        <span><i class="pi pi-circle-fill" aria-hidden="true"></i>
          {{ authenticated ? tr('MI NEGOCIO', 'MY BUSINESS') : tr('MODO DEMOSTRACIÓN', 'DEMONSTRATION MODE') }}
        </span>
        <p v-if="!authenticated">{{ tr('Practica con datos de ejemplo.', 'Practice with example data.') }}</p>
        <RouterLink v-if="isWorkspace" to="/finance/overview">{{ tr('Demo de práctica', 'Practice demo') }}</RouterLink>
        <RouterLink v-else to="/finance/guide" :aria-current="section === 'guide' ? 'page' : undefined">
          {{ tr('Necesito ayuda', 'I need help') }} <i class="pi pi-arrow-up-right" aria-hidden="true"></i>
        </RouterLink>
      </div>
    </aside>
    <button v-if="menuOpen" class="f-backdrop" :aria-label="tr('Cerrar navegación', 'Close navigation')" @click="closeMenu"></button>
    <div class="f-content-shell" :inert="menuOpen">
      <header class="f-topbar">
        <div class="f-topbar-left">
          <button id="finance-menu" class="f-mobile-menu f-icon-button" aria-controls="finance-navigation" :aria-expanded="menuOpen"
            :aria-label="tr('Abrir navegación', 'Open navigation')" @click="menuOpen = !menuOpen">
            <i class="pi pi-bars" aria-hidden="true"></i>
          </button>
          <span class="f-breadcrumb"><template v-if="currentGroup && currentGroup.label[0] !== current?.[2]">
            {{ tr(...currentGroup.label) }} <i class="pi pi-angle-right" aria-hidden="true"></i>
          </template><strong>{{ title }}</strong></span>
        </div>
        <div class="f-topbar-controls">
          <label><i class="pi pi-globe" aria-hidden="true"></i><span class="sr-only">{{ tr('Idioma', 'Language') }}</span>
            <select id="language" :value="locale" @change="setLocale($event.target.value)">
              <option value="en-US">English</option><option value="es-419">Español</option>
            </select>
          </label>
          <template v-if="authenticated">
            <button type="button" class="f-text-link" @click="signOut">{{ tr('Cerrar sesión', 'Sign out') }}</button>
            <span class="f-user-avatar" :title="user.name">{{ initials }}</span>
          </template>
          <template v-else-if="!isWorkspace">
            <label><span class="sr-only">{{ tr('Acceso de demostración', 'Demo access') }}</span>
              <span class="f-role-caption" aria-hidden="true">{{ tr('Acceso', 'Access') }}</span>
              <select id="demo-role" v-model="demoRole">
                <option value="Owner">{{ tr('Administrar', 'Manage') }}</option>
                <option value="FinanceAdmin">{{ tr('Registrar', 'Record') }}</option>
                <option value="Viewer">{{ tr('Solo ver', 'View only') }}</option>
              </select>
            </label>
            <RouterLink v-if="connected" to="/workspace" class="f-text-link">
              {{ user ? tr('Volver a mi negocio', 'Return to my business') : tr('Entrar a mi negocio', 'Sign in to my business') }}
            </RouterLink>
            <span v-else class="f-user-avatar" :title="tr('Operador ficticio', 'Fictional operator')">AR</span>
          </template>
        </div>
      </header>
      <div v-if="!isWorkspace" class="f-demo-banner">
        <span><i class="pi pi-flask" aria-hidden="true"></i><strong>{{ tr('Demo para practicar', 'Practice demo') }}</strong>
          <span>{{ tr('Usa los ejemplos sin mover dinero real', 'Try the examples without moving real money') }}</span></span>
        <span>{{ memoryMode ? tr('Solo esta sesión', 'This session only') : tr('Guardado aquí', 'Saved here') }}
          <i class="pi pi-check-circle" aria-hidden="true"></i></span>
      </div>
      <div v-else-if="authenticated" class="f-demo-banner f-connected-banner">
        <span><i class="pi pi-lock" aria-hidden="true"></i><strong>{{ tr('Espacio conectado', 'Connected workspace') }}</strong></span>
      </div>
      <main ref="main" id="finance-main" tabindex="-1" class="f-main">
        <RouterView v-if="!route.meta.requiresSession || user" />
      </main>
      <footer class="f-footer">
        <span>© 2026 CREDITOR · {{ tr('Prototipo académico de Aplicaciones Web', 'Academic Web Applications prototype') }}</span>
        <div>
          <RouterLink v-if="!isWorkspace" to="/finance/guide">{{ tr('Ayuda', 'Help') }}</RouterLink>
          <RouterLink v-else to="/finance/overview">{{ tr('Demo de práctica', 'Practice demo') }}</RouterLink>
          <RouterLink :to="isWorkspace ? '/workspace/terms' : '/terms'">{{ tr('Términos', 'Terms') }}</RouterLink>
          <RouterLink :to="isWorkspace ? '/workspace/privacy' : '/privacy'">{{ tr('Privacidad', 'Privacy') }}</RouterLink>
        </div>
      </footer>
    </div>
  </div>
</template>
