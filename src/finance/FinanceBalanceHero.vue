<script setup>
import { formatMoney, tr } from '../i18n/index.js';

defineProps({
  currency: { type: String, required: true },
  cash: { type: Number, required: true },
  historyPath: { type: String, required: true },
  payableOnly: Boolean,
});
</script>

<template>
  <div class="f-overview-hero">
    <div>
      <span class="f-eyebrow">{{ tr('TU NEGOCIO, AL DÍA', 'YOUR BUSINESS AT A GLANCE') }}</span>
      <h2>{{ tr('Tu dinero, de un vistazo', 'Your money at a glance') }}</h2>
      <p>{{ payableOnly
        ? tr('Anota lo que entra o sale y revisa tus pagos pendientes.', 'Record money in or out and review your outstanding payments.')
        : tr('Anota lo que entra o sale. Revisa lo que debes y lo que te deben.', 'Record money in or out. Check what you owe and what others owe you.') }}</p>
      <RouterLink :to="historyPath" class="f-hero-history">{{ tr('Ver mis entradas y salidas', 'See money in and out') }} →</RouterLink>
    </div>
    <div class="f-hero-balance">
      <span>{{ tr('Dinero registrado en caja y cuentas', 'Recorded cash and account money') }} · {{ currency }}</span>
      <strong>{{ formatMoney(cash, currency) }}</strong>
      <slot />
    </div>
  </div>
</template>
