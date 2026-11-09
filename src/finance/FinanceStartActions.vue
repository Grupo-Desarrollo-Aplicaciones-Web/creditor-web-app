<script setup>
import { tr } from '../i18n/index.js';
defineProps({ canWrite: Boolean, payableOnly: Boolean });
defineEmits(['entry']);
</script>

<template>
  <section class="f-start" aria-labelledby="f-start-title">
    <h2 id="f-start-title">{{ tr('¿Qué pasó en tu negocio?', 'What happened in your business?') }}</h2>
    <p>{{ payableOnly ? tr('Elige qué quieres registrar.', 'Choose what you want to record.')
      : tr('Elige una opción. Te guiamos paso a paso y revisas antes de guardar.', 'Choose an option. We guide you step by step, then you review before saving.') }}</p>
    <div class="f-start-actions">
      <button type="button" :disabled="!canWrite" @click="$emit('entry', 'in')">
        <i class="pi pi-arrow-down-left" aria-hidden="true"></i><strong>{{ tr('Recibí dinero', 'I received money') }}</strong>
        <span>{{ tr('Por ejemplo, una venta de S/ 50.', 'For example, a sale for S/ 50.') }}</span>
      </button>
      <button type="button" :disabled="!canWrite" @click="$emit('entry', 'out')">
        <i class="pi pi-arrow-up-right" aria-hidden="true"></i><strong>{{ tr('Pagué un gasto', 'I paid an expense') }}</strong>
        <span>{{ tr('Por ejemplo, mercadería o alquiler.', 'For example, stock or rent.') }}</span>
      </button>
      <button type="button" :disabled="!canWrite" @click="$emit('entry', 'purchase')">
        <i class="pi pi-calendar" aria-hidden="true"></i>
        <strong>{{ payableOnly ? tr('Compré a crédito', 'I bought on credit') : tr('Debo o me deben', 'I owe or am owed') }}</strong>
        <span>{{ tr('Hay un pago pendiente para otro día.', 'A payment is due on another day.') }}</span>
      </button>
    </div>
  </section>
</template>
