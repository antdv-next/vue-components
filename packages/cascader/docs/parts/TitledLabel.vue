<script setup lang="ts">
defineProps<{ title?: string, label?: string }>()
</script>

<template>
  <label :title="title">{{ label }}</label>
</template>
