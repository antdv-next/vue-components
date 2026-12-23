<script setup lang="ts">
defineProps<{ type: string }>()
</script>

<template>
  <i :class="`rcicon rcicon-${type}`" />
</template>
