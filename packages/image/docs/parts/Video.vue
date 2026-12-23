<script setup lang="ts">
defineProps<{ src: string }>()
</script>

<template>
  <video muted width="100%" controls :src="src" />
</template>
