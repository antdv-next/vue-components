<script setup lang="ts">
import ResizeObserver from '@v-c/resize-observer'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <ResizeObserver v-for="(on, i) in rows" :key="i">
    <p :title="String(on)" />
  </ResizeObserver>
</template>
