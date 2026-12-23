<script setup lang="ts">
defineProps<{ name: string, country: string, flag: string }>()
</script>

<template>
  <span><span role="img" :aria-label="country">{{ flag }}</span> {{ name }} ({{ country }})</span>
</template>
