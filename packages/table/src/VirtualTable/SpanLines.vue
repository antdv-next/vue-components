<script setup lang="ts">
import type { SpanLine } from './findSpanLines'
import BodyLine from './BodyLine.vue'

defineProps<{ getLines: () => SpanLine[] }>()
</script>

<template>
  <BodyLine
    v-for="line in getLines()"
    :key="line.index"
    :data="line.data"
    :row-key="line.rowKey"
    :index="line.index"
    :style="line.style"
    :get-height="line.getHeight"
    extra
  />
</template>
