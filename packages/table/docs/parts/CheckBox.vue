<script setup lang="ts">
defineProps<{ id: string }>()
</script>

<template>
  <label><input type="checkbox">{{ id }}</label>
</template>
