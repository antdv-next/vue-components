<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <fieldset>
    <legend>{{ title }}</legend>
    <slot />
  </fieldset>
</template>
