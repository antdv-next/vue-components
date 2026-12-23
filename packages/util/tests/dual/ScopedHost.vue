<script setup lang="ts">
import Forward from './Forward.vue'
</script>

<template>
  <section>
    <Forward :bind="{ class: 'open' }">
      <p />
    </Forward>
  </section>
</template>

<style scoped>
p { color: red; }
</style>
