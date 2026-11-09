<script setup>
import { tr } from '../finance/copy.js';
</script>
<template>
  <section class="surface connected-card">
    <h1>{{ tr('Espacio conectado', 'Connected workspace') }}</h1>
    <p>{{ tr('Tu sesión se inició en el servidor CREDITOR.', 'You signed in to the CREDITOR server.') }}</p>
  </section>
</template>
