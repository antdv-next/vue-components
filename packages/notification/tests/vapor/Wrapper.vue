<script setup lang="ts">
defineProps<{ name: string }>()
</script>

<template>
  <section :data-name="name">
    <slot />
  </section>
</template>
