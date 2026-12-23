<script setup lang="ts">
defineOptions({ inheritAttrs: false })

defineProps<{ color: string }>()
</script>

<template>
  <!-- The class, the listener and the state of the slider come from the attributes -->
  <div v-bind="$attrs" :style="{ display: 'block', background: color }" />
</template>
