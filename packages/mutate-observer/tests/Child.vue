<script setup lang="ts">
defineProps<{ tag: string }>()
</script>

<template>
  <component :is="tag" class="child" />
</template>
