<script setup>
import { ref, computed, watch, nextTick } from 'vue';
import { useRoute } from 'vue-router';
import { locale, setLocale } from './i18n/index.js';
import { navigation, tr } from './finance/copy.js';
import { demoRole, memoryMode } from './finance/store.js';
import './finance/finance.css';
const route=useRoute(); const menuOpen=ref(false);
const current=computed(()=>navigation.find(n=>n[0]===route.params.section));
async function closeMenu(){menuOpen.value=false;await nextTick();document.getElementById('finance-menu')?.focus();}
watch([()=>route.path,locale],async()=>{menuOpen.value=false;document.documentElement.lang=locale.value;document.title=(current.value?tr(current.value[2],current.value[3]):'CREDITOR')+' · CREDITOR Demo';await nextTick();document.getElementById('finance-main')?.focus();},{immediate:true});
</script>
<template>
  <a class="skip-link" href="#finance-main">{{ tr('Saltar al contenido','Skip to content') }}</a>
  <div class="finance-app">
    <aside id="finance-navigation" class="f-sidebar" :class="{'f-is-open':menuOpen}" @keydown.esc="closeMenu">
      <RouterLink to="/finance/overview" class="f-brand" aria-label="CREDITOR"><span class="f-logo">C<span></span></span><span>CREDITOR<small>{{ tr('FINANZAS CON CONTEXTO','FINANCE WITH CONTEXT') }}</small></span></RouterLink>
      <div class="f-workspace-label"><span>AS</span><div><strong>Andes Studio</strong><small>{{ tr('Espacio ficticio de aprendizaje','Fictional learning workspace') }}</small></div><i class="pi pi-angle-down" aria-hidden="true"></i></div>
      <span class="f-nav-caption">{{ tr('TU ESPACIO FINANCIERO','YOUR FINANCIAL WORKSPACE') }}</span>
      <nav :aria-label="tr('Navegación principal','Main navigation')"><RouterLink v-for="n in navigation" :key="n[0]" :to="'/finance/'+n[0]" class="f-nav-link"><i :class="'pi '+n[1]" aria-hidden="true"></i><span>{{ tr(n[2],n[3]) }}</span><span v-if="n[0]==='reconciliation'" class="f-nav-dot" aria-hidden="true"></span></RouterLink></nav>
      <div class="f-sidebar-bottom"><span><i class="pi pi-circle-fill" aria-hidden="true"></i> {{ tr('MODO DEMOSTRACIÓN','DEMONSTRATION MODE') }}</span><p>{{ tr('Explora con datos ficticios. Tu banco permanece desconectado.','Explore with fictional data. Your bank stays disconnected.') }}</p><RouterLink to="/finance/guide">{{ tr('Aprender a usar CREDITOR','Learn to use CREDITOR') }} <i class="pi pi-arrow-up-right" aria-hidden="true"></i></RouterLink></div>
    </aside>
    <button v-if="menuOpen" class="f-backdrop" :aria-label="tr('Cerrar navegación','Close navigation')" @click="closeMenu"></button>
    <div class="f-content-shell">
      <header class="f-topbar"><div class="f-topbar-left"><button id="finance-menu" class="f-mobile-menu f-icon-button" aria-controls="finance-navigation" :aria-expanded="menuOpen" :aria-label="tr('Abrir navegación','Open navigation')" @click="menuOpen=!menuOpen"><i class="pi pi-bars" aria-hidden="true"></i></button><span class="f-breadcrumb">{{ tr('Mi espacio','My workspace') }} <i class="pi pi-angle-right" aria-hidden="true"></i> <strong>{{ current?tr(current[2],current[3]):'CREDITOR' }}</strong></span></div><div class="f-topbar-controls"><label><i class="pi pi-globe" aria-hidden="true"></i><span class="sr-only">{{ tr('Idioma','Language') }}</span><select id="language" :value="locale" @change="setLocale($event.target.value)"><option value="en-US">English</option><option value="es-419">Español</option></select></label><label><span class="f-role-caption">{{ tr('Rol demo','Demo role') }}</span><select id="demo-role" v-model="demoRole"><option>Owner</option><option>FinanceAdmin</option><option>Viewer</option></select></label><span class="f-user-avatar" :title="tr('Operador ficticio','Fictional operator')">AR</span></div></header>
      <div class="f-demo-banner"><span><i class="pi pi-flask" aria-hidden="true"></i><strong>{{ tr('Datos de demostración','Demonstration data') }}</strong> <span>{{ tr('API falsa en el navegador · sin operaciones reales','Fake API in your browser · no real transactions') }}</span></span><span>{{ memoryMode?tr('Solo esta sesión','This session only'):tr('Guardado local','Saved locally') }} <i class="pi pi-check-circle" aria-hidden="true"></i></span></div>
      <main id="finance-main" tabindex="-1" class="f-main"><RouterView /></main>
      <footer class="f-footer"><span>© 2026 CREDITOR · {{ tr('Prototipo académico de Aplicaciones Web','Academic Web Applications prototype') }}</span><div><RouterLink to="/finance/guide">{{ tr('Guía de la demo','Demo guide') }}</RouterLink><RouterLink to="/terms">{{ tr('Términos','Terms') }}</RouterLink><RouterLink to="/privacy">{{ tr('Privacidad','Privacy') }}</RouterLink></div></footer>
    </div>
  </div>
</template>
