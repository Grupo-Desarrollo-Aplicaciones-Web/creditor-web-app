<script setup>
import { useRoute } from 'vue-router';
import { tr } from '../i18n/index.js';
const route = useRoute();
</script>

<template>
  <div class="f-page"><section class="f-card">
    <template v-if="route.path.endsWith('/privacy')">
      <h1>{{ tr('Privacidad', 'Privacy') }}</h1>
      <p>{{ tr('Los registros del espacio conectado se guardan en el servidor y se limitan a los miembros autorizados del negocio. La sesión se conserva en memoria mientras la aplicación está abierta.', 'Connected workspace records are stored on the server and restricted to authorized business members. The session is kept in memory while the application is open.') }}</p>
    </template>
    <template v-else>
      <h1>{{ tr('Términos', 'Terms') }}</h1>
      <p>{{ tr('CREDITOR es un proyecto académico de registro financiero. Usa datos ficticios. Registrar un abono o movimiento no transfiere dinero.', 'CREDITOR is an academic financial recording project. Use fictional data. Recording a payment or movement does not transfer money.') }}</p>
    </template>
  </section></div>
</template>
