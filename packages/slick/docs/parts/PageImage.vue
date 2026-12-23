<script setup lang="ts">
defineProps<{ src: string }>()
</script>

<template>
  <a>
    <img :src="src">
  </a>
</template>
