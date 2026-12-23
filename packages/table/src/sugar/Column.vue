<script setup lang="ts">
import type { ColumnProps } from './interface'
/**
 * This is a syntactic sugar for `columns` prop.
 * So HOC will not work on this.
 */
withDefaults(defineProps<ColumnProps<any>>(), {
  title: undefined,
  resizable: undefined,
  hidden: undefined,
  ellipsis: undefined,
  fixed: undefined,
})
</script>

<template>
  <component :is="null" />
</template>
