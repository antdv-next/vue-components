<script setup lang="ts">
import type { ResizeObserverProps } from '../../src'
import ResizeObserver from '../../src'
import Child from './Child.vue'

defineProps<ResizeObserverProps & { kind: string, tag?: string }>()
</script>

<template>
  <ResizeObserver :disabled="disabled" @resize="onResize">
    <p v-if="kind === 'p'" />
    <b v-else-if="kind === 'b'" />
    <Child v-else-if="kind === 'component'" :tag="tag" />
    <!-- The element of the inner one is also the root of the outer one -->
    <ResizeObserver v-else @resize="onResize">
      <u v-if="kind === 'u'" />
      <i v-else />
    </ResizeObserver>
  </ResizeObserver>
</template>
