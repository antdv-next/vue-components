<script setup lang="ts">
import type { BodyProps } from './interface'
import { clsx } from '@v-c/util'
import { computed } from 'vue'
import { useProvidePerfContext } from '../context/PerfContext'
import { useInjectTableContext } from '../context/TableContext'
import useFlattenRecords from '../hooks/useFlattenRecords'
import toTag from '../utils/tag'
import { getColumnsKey } from '../utils/valueUtil'
import BodyRow from './BodyRow.vue'
import ExpandedRow from './ExpandedRow.vue'
import MeasureRow from './MeasureRow.vue'

defineOptions({ name: 'TableBody' })

const props = defineProps<BodyProps>()

const EMPTY_OBJECT: Record<string, any> = Object.freeze({}) as Record<string, any>

useProvidePerfContext()

const context = useInjectTableContext()

// Fall back to one shared object: a fresh `{}` on every recompute is a new prop for every row.
const bodyCls = computed(() => context.classNames?.body || EMPTY_OBJECT)
const bodyStyles = computed(() => context.styles?.body || EMPTY_OBJECT)

const flattenData = useFlattenRecords(
  computed(() => props.data),
  computed(() => context.childrenColumnName),
  computed(() => context.expandedKeys),
  computed(() => context.getRowKey),
)
// Not a ref to the template, which would pass on its value
const rows = { flattenData }

const rowKeys = computed(() => flattenData.value.map(item => item.rowKey))

// `flattenColumns` / `colWidths` are replaced on every Table render; reuse the previous
// object while its values are unchanged so rows don't receive a new prop each time.
let lastExpandedRowInfo: { offset: number, colSpan: number, sticky: number } | undefined
const expandedRowInfo = computed(() => {
  const expandedColSpan = context.flattenColumns.length - (context.expandedRowOffset || 0)
  let expandedStickyStart = 0
  for (let i = 0; i < (context.expandedRowOffset || 0); i += 1) {
    expandedStickyStart += context.colWidths[i] || 0
  }
  const next = {
    offset: context.expandedRowOffset || 0,
    colSpan: expandedColSpan,
    sticky: expandedStickyStart,
  }
  const prev = lastExpandedRowInfo
  if (prev && prev.offset === next.offset && prev.colSpan === next.colSpan && prev.sticky === next.sticky) {
    return prev
  }
  lastExpandedRowInfo = next
  return next
})

const components = computed(() => ({
  wrapper: context.getComponent(['body', 'wrapper'], 'tbody'),
  tr: context.getComponent(['body', 'row'], 'tr'),
  td: context.getComponent(['body', 'cell'], 'td'),
  th: context.getComponent(['body', 'cell'], 'th'),
}))
</script>

<template>
  <component
    :is="toTag(components.wrapper)"
    :style="bodyStyles.wrapper"
    :class="clsx(`${context.prefixCls}-tbody`, bodyCls.wrapper)"
  >
    <MeasureRow
      v-if="measureColumnWidth"
      :prefix-cls="context.prefixCls"
      :columns-key="getColumnsKey(context.flattenColumns)"
      :on-column-resize="context.onColumnResize"
      :columns="context.flattenColumns"
    />
    <template v-if="data.length">
      <BodyRow
        v-for="(item, idx) in flattenData"
        :key="item.rowKey"
        :class-names="bodyCls"
        :styles="bodyStyles"
        :row-key="item.rowKey"
        :row-keys="expandedRowInfo.offset ? rowKeys : undefined"
        :record="item.record"
        :index="idx"
        :render-index="item.index"
        :row-component="components.tr"
        :cell-component="components.td"
        :scope-cell-component="components.th"
        :indent="item.indent"
        :expanded-row-info="expandedRowInfo"
        :flatten-data="rows.flattenData"
      />
    </template>
    <ExpandedRow
      v-else
      expanded
      :class-name="`${context.prefixCls}-placeholder`"
      :prefix-cls="context.prefixCls"
      :component="components.tr"
      :cell-component="components.td"
      :col-span="context.flattenColumns.length"
      is-empty
      :content="context.emptyNode"
    />
  </component>
</template>
