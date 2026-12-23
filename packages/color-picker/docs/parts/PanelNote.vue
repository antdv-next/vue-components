<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <p style="margin: 8px 0; color: #666;">
    {{ text }}
  </p>
</template>
