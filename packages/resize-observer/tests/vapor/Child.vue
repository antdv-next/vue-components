<script setup lang="ts">
import ResizeObserver from '../../src'

defineProps<{ tag?: string }>()
</script>

<template>
  <ResizeObserver>
    <em v-if="tag === 'em'" />
    <strong v-else />
  </ResizeObserver>
</template>
