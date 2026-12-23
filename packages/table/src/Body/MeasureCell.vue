<script setup lang="ts">
import type { MeasureCellProps } from './interface'
import ResizeObserver from '@v-c/resize-observer'
import { useLayoutEffect } from '@v-c/util/dist/hooks/useLayoutEffect'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { ref } from 'vue'

defineOptions({ name: 'TableMeasureCell' })

const props = defineProps<MeasureCellProps>()

const cellRef = ref<HTMLTableCellElement | null>(null)
const renderNode = useRenderNode()

useLayoutEffect(() => {
  if (cellRef.value) {
    props.onColumnResize(props.columnKey, cellRef.value.offsetWidth)
  }
}, [])
</script>

<template>
  <ResizeObserver :data="columnKey">
    <td
      ref="cellRef"
      :style="{ paddingTop: 0, paddingBottom: 0, borderTop: 0, borderBottom: 0, height: 0 }"
    >
      <div :style="{ height: 0, overflow: 'hidden', fontWeight: 'bold' }">
        <component :is="renderNode(title || '\u00A0')" />
      </div>
    </td>
  </ResizeObserver>
</template>
