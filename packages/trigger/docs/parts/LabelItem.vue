<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <label style="display: inline-flex; padding: 0 8px; align-items: center">
    {{ title }}
    <span style="width: 4px" />
    <slot />
  </label>
</template>
