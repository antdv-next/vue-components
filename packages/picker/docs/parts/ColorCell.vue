<script setup lang="ts">
defineProps<{ text: string | number, background: string }>()
</script>

<template>
  <div :style="{ background }">
    {{ text }}
  </div>
</template>
