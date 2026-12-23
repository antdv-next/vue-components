<script setup lang="ts">
defineProps<{ label: string, count: number }>()
</script>

<template>
  <div>
    {{ label }}:{{ count }} items
  </div>
</template>
