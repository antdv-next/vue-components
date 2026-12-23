<script setup lang="ts">
defineProps<{ text?: string, href?: string }>()
</script>

<template>
  <a :href="href">{{ text }}</a>
</template>
