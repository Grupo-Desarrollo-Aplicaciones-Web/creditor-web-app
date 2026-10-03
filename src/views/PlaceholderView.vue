<script setup>
import { useRoute } from 'vue-router';
import { t } from '../i18n/index.js';
const route = useRoute();
</script>
<template><section class="page"><h1>{{ t(route.meta.title) }}</h1><p>{{ t('common.demoNotice') }}</p></section></template>
