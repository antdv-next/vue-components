<script setup lang="ts">
import type { ListRef } from '@v-c/virtual-list'
import VirtualList from '@v-c/virtual-list'
import { computed, ref, watchEffect } from 'vue'
import '../virtual-list.less'

const props = defineProps<{
  columns: { width: number }[]
  data: readonly any[]
  scrollbarSize: number
  setBodyRef: (el: any) => void
  onScroll?: (info: { currentTarget?: HTMLElement, scrollLeft?: number }) => void
  /** Scrolls horizontally too. */
  scrollX?: boolean
}>()

const listRef = ref<ListRef | null>(null)

watchEffect(() => {
  props.setBodyRef(listRef.value?.nativeElement)
})

const columnWidths = computed(() => props.columns.map(({ width }, index) =>
  index === props.columns.length - 1 ? width - props.scrollbarSize - 1 : width))
const totalWidth = computed(() => columnWidths.value.reduce((total, width) => total + width, 0))

function onListScroll(event: Event) {
  // The list scrolls sideways by itself and tells so below, its element stays at 0
  if (!props.scrollX)
    props.onScroll?.({ currentTarget: event.currentTarget as HTMLElement })
}

function onVirtualScroll({ x }: { x: number }) {
  if (props.scrollX)
    props.onScroll?.({ scrollLeft: x })
}
</script>

<template>
  <VirtualList
    ref="listRef"
    class="virtual-grid"
    :data="data as any[]"
    :height="300"
    :item-height="50"
    item-key="key"
    :scroll-width="scrollX ? totalWidth : undefined"
    @scroll="onListScroll"
    @virtual-scroll="onVirtualScroll"
  >
    <template #default="{ index, style }">
      <div :style="[style, { display: 'flex' }]">
        <div
          v-for="(width, columnIndex) in columnWidths"
          :key="columnIndex"
          class="virtual-cell"
          :class="columnIndex === columns.length - 1 ? 'virtual-cell-last' : null"
          :style="{ width: `${width}px`, height: '50px', lineHeight: '50px' }"
        >
          r{{ index }}, c{{ columnIndex }}
        </div>
      </div>
    </template>
  </VirtualList>
</template>
