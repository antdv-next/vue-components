<script setup lang="ts">
import type { Key } from '../interface'
import type { MeasureRowProps } from './interface'
import ResizeObserver from '@v-c/resize-observer'
import isVisible from '@v-c/util/dist/Dom/isVisible'
import { ref } from 'vue'
import cloneTitle from './cloneTitle'
import MeasureCell from './MeasureCell.vue'

defineOptions({ name: 'TableMeasureRowContent' })

const props = defineProps<MeasureRowProps>()

// The row holds copies of the column titles, which may contain controls such as a
// select-all checkbox. aria-hidden alone leaves those focusable; visibility: hidden
// takes them out of the tab order while the row still lays out for measuring, and
// inert also covers a title that sets visibility: visible on itself.

const ResizeObserverCollection = ResizeObserver.Collection

const rowRef = ref<HTMLTableRowElement | null>(null)

function onBatchResize(infoList: { data: any, size: { offsetWidth: number } }[]) {
  if (isVisible(rowRef.value as any)) {
    infoList.forEach(({ data: columnKey, size }) => {
      props.onColumnResize(columnKey, size.offsetWidth)
    })
  }
}

function getTitle(columnKey: Key) {
  return cloneTitle(props.columns.find(col => col.key === columnKey)?.title)
}
</script>

<template>
  <tr
    ref="rowRef"
    aria-hidden="true"
    :class="`${prefixCls}-measure-row`"
    :style="{ height: 0, visibility: 'hidden' }"
    :inert="true"
  >
    <ResizeObserverCollection :on-batch-resize="onBatchResize">
      <MeasureCell
        v-for="columnKey in columnsKey"
        :key="columnKey"
        :column-key="columnKey"
        :on-column-resize="onColumnResize"
        :title="getTitle(columnKey)"
      />
    </ResizeObserverCollection>
  </tr>
</template>
