<script setup lang="ts">
/** The content of a row or a header in the demos. */
defineProps<{ text?: string, height?: number, background?: string }>()
</script>

<template>
  <div
    :style="{
      padding: '0 12px',
      boxSizing: 'border-box',
      height: `${height ?? 32}px`,
      lineHeight: `${height ?? 32}px`,
      borderBottom: '1px solid #efefef',
      background: background ?? '#fff',
    }"
  >
    {{ text }}
  </div>
</template>
