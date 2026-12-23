<script setup lang="ts">
import type { FooterProps } from './interface'
import { reactive, watchEffect } from 'vue'
import { useInjectTableContext } from '../context/TableContext'
import { useProvideSummaryContext } from './SummaryContext'

defineOptions({ name: 'TableFooter', inheritAttrs: false })

const props = defineProps<FooterProps>()

const context = useInjectTableContext()

const summaryContext = reactive<any>({
  stickyOffsets: props.stickyOffsets,
  flattenColumns: props.flattenColumns,
  scrollColumnIndex: null as number | null,
})
watchEffect(() => {
  const lastColumnIndex = props.flattenColumns.length - 1
  const scrollColumn = props.flattenColumns[lastColumnIndex]
  summaryContext.stickyOffsets = props.stickyOffsets
  summaryContext.flattenColumns = props.flattenColumns
  summaryContext.scrollColumnIndex = scrollColumn?.scrollbar ? lastColumnIndex : null
})

useProvideSummaryContext(summaryContext as any)
</script>

<template>
  <tfoot :class="`${context.prefixCls}-summary`">
    <slot />
  </tfoot>
</template>
