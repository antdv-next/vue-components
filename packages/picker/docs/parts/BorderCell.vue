<script setup lang="ts">
withDefaults(defineProps<{ text: number, width: string, height: string, color?: string }>(), {
  color: '#CCC',
})
</script>

<template>
  <div :style="{ width, height, borderTop: '3px solid #CCC', borderTopColor: color }">
    {{ text }}
  </div>
</template>
