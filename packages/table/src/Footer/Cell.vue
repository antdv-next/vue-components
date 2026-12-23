<script setup lang="ts">
import type { SummaryCellProps } from './interface'
import useSlotSource from '@v-c/util/dist/hooks/useSlotSource'
import { computed } from 'vue'
import Cell from '../Cell/index.vue'
import { useInjectTableContext } from '../context/TableContext'
import { getCellFixedInfo } from '../utils/fixUtil'
import { useInjectSummaryContext } from './SummaryContext'

defineOptions({ name: 'TableSummaryCell' })

const slots = defineSlots<{ default?: () => any }>()

// Just the names, so that anything Vue can render is fine, like `colSpan="2"`
const props = defineProps(['className', 'index', 'colSpan', 'rowSpan', 'align']) as SummaryCellProps

const context = useInjectTableContext()
const summaryContext = useInjectSummaryContext()

const mergedColSpan = computed(() => {
  const lastIndex = props.index + (props.colSpan || 1) - 1
  const scrollColumnIndex = summaryContext.scrollColumnIndex
  return scrollColumnIndex !== null && lastIndex + 1 === scrollColumnIndex
    ? (props.colSpan || 1) + 1
    : (props.colSpan || 1)
})

const fixedInfo = computed(() => {
  const stickyOffsets = summaryContext.stickyOffsets || { start: [], end: [], widths: [] }
  return getCellFixedInfo(
    props.index,
    props.index + mergedColSpan.value - 1,
    summaryContext.flattenColumns || [],
    stickyOffsets as any,
  )
})

// `render` and not a slot: the content memo of Cell can't see a slot change
const slotSource = useSlotSource(slots)
function renderSlot() {
  void slotSource.value
  return slots.default?.()
}
</script>

<template>
  <Cell
    v-bind="fixedInfo"
    :class-name="className"
    :index="index"
    component="td"
    :prefix-cls="context.prefixCls"
    :align="align"
    :col-span="mergedColSpan"
    :row-span="rowSpan"
    :render="renderSlot"
  />
</template>
