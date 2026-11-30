<script setup>
import { computed } from 'vue';
import { navigation, groupForSection, tr } from './copy.js';
const props = defineProps({ section: {type:String,required:true} });
const group = computed(()=>groupForSection(props.section));
const entries = ids => ids.map(id=>navigation.find(entry=>entry[0]===id));
</script>
<template>
  <nav v-if="group&&group.sections.length>1" class="f-section-nav" :aria-label="tr('Opciones de ','Options in ')+tr(...group.label)">
    <RouterLink v-for="entry in entries(group.primary)" :key="entry[0]" :to="'/finance/'+entry[0]" :aria-current="section===entry[0]?'page':undefined"><i :class="'pi '+entry[1]" aria-hidden="true"></i>{{ tr(entry[2],entry[3]) }}</RouterLink>
    <details v-if="group.more.length" :key="section" class="f-more-options" :open="group.more.includes(section)">
      <summary><i class="pi pi-ellipsis-h" aria-hidden="true"></i>{{ tr('Más opciones','More options') }}<i class="pi pi-chevron-down" aria-hidden="true"></i></summary>
      <div class="f-more-links"><RouterLink v-for="entry in entries(group.more)" :key="entry[0]" :to="'/finance/'+entry[0]" :aria-current="section===entry[0]?'page':undefined"><i :class="'pi '+entry[1]" aria-hidden="true"></i>{{ tr(entry[2],entry[3]) }}</RouterLink></div>
    </details>
  </nav>
</template>
