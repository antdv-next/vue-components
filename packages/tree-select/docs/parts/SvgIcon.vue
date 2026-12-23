<script setup lang="ts">
import type { CSSProperties } from 'vue'

defineProps<{ path: string, svgStyle?: CSSProperties }>()
</script>

<template>
  <i>
    <svg
      viewBox="0 0 1024 1024"
      width="1em"
      height="1em"
      fill="currentColor"
      :style="{ verticalAlign: '-.125em', ...svgStyle }"
    >
      <path :d="path" />
    </svg>
  </i>
</template>
