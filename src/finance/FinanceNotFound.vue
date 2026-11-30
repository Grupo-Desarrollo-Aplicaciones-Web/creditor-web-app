<script setup>
import { tr } from './copy.js';
</script>
<template><div class="f-page"><article class="f-card f-empty f-onboarding"><span class="f-eyebrow">404</span><h1>{{ tr('No encontramos esa página','We could not find that page') }}</h1><p>{{ tr('Vuelve al inicio para continuar con tu demo.','Return home to continue your demo.') }}</p><RouterLink to="/finance/overview" class="primary-link">{{ tr('Ir al inicio','Go home') }}</RouterLink></article></div></template>
