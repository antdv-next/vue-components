<script setup lang="ts">
import type { ColumnGroupProps } from './interface'
/**
 * This is a syntactic sugar for `columns` prop.
 * So HOC will not work on this.
 */
withDefaults(defineProps<ColumnGroupProps<any>>(), {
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
