<script setup lang="ts">
import type { ColGroupProps } from './interface'
import { computed, mergeProps } from 'vue'
import { useInjectTableContext } from './context/TableContext'
import { INTERNAL_COL_DEFINE } from './utils/legacyUtil'

defineOptions({ name: 'TableColGroup' })

const props = defineProps<ColGroupProps>()

const context = useInjectTableContext()

const cols = computed(() => {
  const { colWidths, columns, columCount } = props
  const cols: { key: number, attrs: Record<string, any> }[] = []
  const len = columCount || columns?.length || 0

  let mustInsert = false
  for (let i = len - 1; i >= 0; i -= 1) {
    const width = colWidths[i]
    const column = columns && columns[i]
    let additionalProps: Record<string, any> | undefined
    let minWidth: number | undefined
    if (column) {
      additionalProps = (column as any)[INTERNAL_COL_DEFINE]
      if (context.tableLayout === 'auto') {
        minWidth = column.minWidth
      }
    }

    if (width || minWidth || additionalProps || mustInsert) {
      const mergedWidth = typeof width === 'number' ? `${width}px` : width
      const mergedMinWidth = typeof minWidth === 'number' ? `${minWidth}px` : minWidth
      const { columnType, ...restAdditionalProps } = additionalProps || {}
      cols.unshift({
        key: i,
        attrs: mergeProps({ style: { width: mergedWidth, minWidth: mergedMinWidth } }, restAdditionalProps),
      })
      mustInsert = true
    }
  }

  return cols
})
</script>

<template>
  <colgroup v-if="cols.length > 0">
    <col v-for="{ key, attrs } in cols" :key="key" v-bind="attrs">
  </colgroup>
</template>
