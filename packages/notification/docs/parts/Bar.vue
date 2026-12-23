<script setup lang="ts">
import type { CSSProperties } from 'vue'

defineProps<{ className?: string, percent: number, style?: CSSProperties }>()
</script>

<template>
  <div :class="className" :style="[style, { width: `${percent}%`, background: 'tomato', right: 'auto' }]" />
</template>
