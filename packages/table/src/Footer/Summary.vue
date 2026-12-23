<script setup lang="ts">
import type { SummaryProps } from './interface'

defineOptions({ name: 'TableSummary' })

defineProps(['fixed']) as SummaryProps
</script>

<template>
  <slot />
</template>
