<script setup lang="ts">
defineProps<{ color: string, icon: string }>()
</script>

<template>
  <span :style="{ color }">{{ icon }}</span>
</template>
