<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <b :style="{ color: '#08c' }">{{ text }}</b>
</template>
