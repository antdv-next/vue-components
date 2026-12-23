<script setup lang="ts">
defineProps<{ value: number, dragging: boolean }>()
</script>

<template>
  <span
    :style="{
      position: 'absolute',
      left: `${value}%`,
      top: '-20px',
      transform: 'translateX(-50%)',
      color: dragging ? '#f5222d' : '#666',
    }"
  >{{ value }}%</span>
</template>
