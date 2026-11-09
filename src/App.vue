<script setup>
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { locale, setLocale } from './i18n/index.js';
import { navigation, taskGroups, groupForSection, tr } from './finance/copy.js';
import { demoRole, memoryMode } from './finance/store.js';
import { connected } from './contexts/identity/application/session.js';
import './finance/finance.css';
const logoUrl = `${import.meta.env.BASE_URL}favicon.svg`;
const route=useRoute(); const menuOpen=ref(false);
const sidebar=ref(null);
const current=computed(()=>navigation.find(n=>n[0]===route.params.section));
const currentGroup=computed(()=>groupForSection(route.params.section));
async function closeMenu(){menuOpen.value=false;await nextTick();document.getElementById('finance-menu')?.focus();}
watch(menuOpen,async open=>{if(open){await nextTick();sidebar.value?.querySelector('a[aria-current="page"],a[href]')?.focus();}});
function trapMenu(event){if(!menuOpen.value)return;const items=[...sidebar.value.querySelectorAll('a[href],button:not([disabled])')].filter(el=>el.getClientRects().length);const first=items[0],last=items.at(-1);if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}
let menuMedia;
function closeDesktopMenu(){if(!menuMedia.matches)menuOpen.value=false;}
onMounted(()=>{menuMedia=matchMedia('(max-width: 60rem)');menuMedia.addEventListener('change',closeDesktopMenu);});
onBeforeUnmount(()=>menuMedia?.removeEventListener('change',closeDesktopMenu));
watch([()=>route.path,locale],async()=>{menuOpen.value=false;document.documentElement.lang=locale.value;document.title=(current.value?tr(current.value[2],current.value[3]):'CREDITOR')+(route.meta.connected ? ' · CREDITOR' : ' · CREDITOR Demo');await nextTick();document.getElementById('finance-main')?.focus();},{immediate:true});
</script>
<template>
  <RouterView v-if="route.meta.connected" />
  <template v-else>
  <a class="skip-link" href="#finance-main">{{ tr('Saltar al contenido','Skip to content') }}</a>
  <div class="finance-app" :class="{'f-print-report':route.params.section==='reports'}">
    <aside ref="sidebar" id="finance-navigation" class="f-sidebar" :class="{'f-is-open':menuOpen}" @keydown.esc="closeMenu" @keydown.tab="trapMenu">
      <div class="f-sidebar-brand-row"><RouterLink to="/finance/overview" class="f-brand" aria-label="CREDITOR"><img class="f-logo" :src="logoUrl" alt="" /><span>CREDITOR<small>{{ tr('FINANZAS CON CONTEXTO','FINANCE WITH CONTEXT') }}</small></span></RouterLink><button type="button" class="f-icon-button f-mobile-close" :aria-label="tr('Cerrar menú','Close menu')" @click="closeMenu"><i class="pi pi-times" aria-hidden="true"></i></button></div>
      <div class="f-workspace-label"><span>AS</span><div><strong>Andes Studio</strong><small>{{ tr('Negocio de ejemplo','Example business') }}</small></div><i class="pi pi-angle-down" aria-hidden="true"></i></div>
      <span class="f-nav-caption">{{ tr('¿QUÉ QUIERES HACER?','WHAT WOULD YOU LIKE TO DO?') }}</span>
      <nav :aria-label="tr('Navegación principal','Main navigation')" class="f-task-navigation">
        <RouterLink v-for="group in taskGroups" :key="group.id" :to="'/finance/'+group.sections[0]" class="f-nav-link" :class="{'f-nav-link--active':currentGroup?.id===group.id}" :aria-current="currentGroup?.id===group.id?'page':undefined" :aria-label="tr(...group.label)" :aria-describedby="'task-hint-'+group.id">
          <i :class="'pi '+group.icon" aria-hidden="true"></i><span><strong>{{ tr(...group.label) }}</strong><small :id="'task-hint-'+group.id">{{ tr(...group.hint) }}</small></span>
        </RouterLink>
      </nav>
      <div class="f-sidebar-bottom"><RouterLink v-if="connected" to="/workspace">{{ tr('Espacio conectado','Connected workspace') }}</RouterLink><span><i class="pi pi-circle-fill" aria-hidden="true"></i> {{ tr('MODO DEMOSTRACIÓN','DEMONSTRATION MODE') }}</span><p>{{ tr('Practica con datos de ejemplo.','Practice with example data.') }}</p><RouterLink to="/finance/guide" :aria-current="route.params.section==='guide'?'page':undefined">{{ tr('Necesito ayuda','I need help') }} <i class="pi pi-arrow-up-right" aria-hidden="true"></i></RouterLink></div>
    </aside>
    <button v-if="menuOpen" class="f-backdrop" :aria-label="tr('Cerrar navegación','Close navigation')" @click="closeMenu"></button>
    <div class="f-content-shell" :inert="menuOpen">
      <header class="f-topbar"><div class="f-topbar-left"><button id="finance-menu" class="f-mobile-menu f-icon-button" aria-controls="finance-navigation" :aria-expanded="menuOpen" :aria-label="tr('Abrir navegación','Open navigation')" @click="menuOpen=!menuOpen"><i class="pi pi-bars" aria-hidden="true"></i></button><span class="f-breadcrumb"><template v-if="currentGroup&&currentGroup.label[0]!==current?.[2]">{{ tr(...currentGroup.label) }} <i class="pi pi-angle-right" aria-hidden="true"></i></template><strong>{{ current?tr(current[2],current[3]):'CREDITOR' }}</strong></span></div><div class="f-topbar-controls"><label><i class="pi pi-globe" aria-hidden="true"></i><span class="sr-only">{{ tr('Idioma','Language') }}</span><select id="language" :value="locale" @change="setLocale($event.target.value)"><option value="en-US">English</option><option value="es-419">Español</option></select></label><label><span class="sr-only">{{ tr('Acceso de demostración','Demo access') }}</span><span class="f-role-caption" aria-hidden="true">{{ tr('Acceso','Access') }}</span><select id="demo-role" v-model="demoRole"><option value="Owner">{{ tr('Administrar','Manage') }}</option><option value="FinanceAdmin">{{ tr('Registrar','Record') }}</option><option value="Viewer">{{ tr('Solo ver','View only') }}</option></select></label><span class="f-user-avatar" :title="tr('Operador ficticio','Fictional operator')">AR</span></div></header>
      <div class="f-demo-banner"><span><i class="pi pi-flask" aria-hidden="true"></i><strong>{{ tr('Demo para practicar','Practice demo') }}</strong> <span>{{ tr('Usa los ejemplos sin mover dinero real','Try the examples without moving real money') }}</span></span><span>{{ memoryMode?tr('Solo esta sesión','This session only'):tr('Guardado aquí','Saved here') }} <i class="pi pi-check-circle" aria-hidden="true"></i></span></div>
      <main id="finance-main" tabindex="-1" class="f-main"><RouterView /></main>
      <footer class="f-footer"><span>© 2026 CREDITOR · {{ tr('Prototipo académico de Aplicaciones Web','Academic Web Applications prototype') }}</span><div><RouterLink to="/finance/guide">{{ tr('Ayuda','Help') }}</RouterLink><RouterLink to="/terms">{{ tr('Términos','Terms') }}</RouterLink><RouterLink to="/privacy">{{ tr('Privacidad','Privacy') }}</RouterLink></div></footer>
    </div>
  </div>
  </template>
</template>
