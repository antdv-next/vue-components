<script setup lang="ts">
import type { ExtraRenderInfo, ListRef } from '@v-c/virtual-list'
import type { CSSProperties } from 'vue'
import type { Key, VirtualScrollConfig } from '../interface'
import type { GridProps } from './interface'
import VirtualList from '@v-c/virtual-list'
import { computed, reactive, ref, toRaw, watch, watchEffect } from 'vue'
import { useInjectTableContext } from '../context/TableContext'
import useFlattenRecords from '../hooks/useFlattenRecords'
import BodyLine from './BodyLine.vue'
import { useInjectStaticContext, useProvideGridContext } from './context'
import findSpanLines from './findSpanLines'
import renderSpanLines from './renderSpanLines'

defineOptions({ name: 'TableBodyGrid' })

const props = defineProps<GridProps>()

const ALIGN_MAP: Record<string, 'top' | 'bottom' | 'auto'> = {
  start: 'top',
  end: 'bottom',
  nearest: 'auto',
}

const tableContext = useInjectTableContext()
const staticContext = useInjectStaticContext()
const listRef = ref<ListRef | null>(null)

const flattenData = useFlattenRecords(
  computed(() => props.data),
  computed(() => tableContext.childrenColumnName),
  computed(() => tableContext.expandedKeys),
  computed(() => tableContext.getRowKey),
)

const columnsWidth = computed<[key: Key, width: number, total: number][]>(() => {
  let total = 0
  return tableContext.flattenColumns.map(({ width, minWidth, key }) => {
    const finalWidth = Math.max((width as number) || 0, (minWidth as number) || 0)
    total += finalWidth
    return [key as Key, finalWidth, total]
  })
})

const columnsOffset = computed(() => columnsWidth.value.map(colWidth => colWidth[2]))

watch(
  columnsWidth,
  (newColumns) => {
    newColumns.forEach(([key, width]) => {
      tableContext.onColumnResize(key, width)
    })
  },
  { immediate: true },
)

const gridContext = reactive({
  columnsOffset: [] as number[],
})
watchEffect(() => {
  gridContext.columnsOffset = columnsOffset.value
})
useProvideGridContext(gridContext)

function getSpanLines(info: ExtraRenderInfo) {
  return findSpanLines(info, tableContext.flattenColumns, toRaw(flattenData.value))
}

function extraRender(info: ExtraRenderInfo) {
  return renderSpanLines(info, getSpanLines)
}

const exposed: any = {
  scrollTo: (config: VirtualScrollConfig) => {
    if (!listRef.value) {
      return
    }
    const { align, offset, ...restConfig } = config || {}
    const virtualAlign = (align ? ALIGN_MAP[align] : undefined) ?? (offset ? 'top' : 'auto')

    listRef.value.scrollTo({
      ...restConfig,
      offset,
      align: virtualAlign,
    } as any)
  },
  get nativeElement() {
    const native = listRef.value?.nativeElement as any
    return native && typeof native === 'object' && 'value' in native ? native.value : native
  },
}

Object.defineProperty(exposed, 'scrollLeft', {
  get: () => listRef.value?.getScrollInfo().x || 0,
  set: (value: number) => {
    listRef.value?.scrollTo({ left: value })
  },
})

Object.defineProperty(exposed, 'scrollTop', {
  get: () => listRef.value?.getScrollInfo().y || 0,
  set: (value: number) => {
    listRef.value?.scrollTo({ top: value })
  },
})

defineExpose(exposed)

const tblPrefixCls = computed(() => `${tableContext.prefixCls}-tbody`)

const listStyles = computed(() => {
  const horizontalScrollBar: CSSProperties = {}
  if (staticContext.sticky) {
    horizontalScrollBar.position = 'sticky'
    horizontalScrollBar.bottom = 0
    if (typeof staticContext.sticky === 'object' && staticContext.sticky.offsetScroll) {
      horizontalScrollBar.bottom = staticContext.sticky.offsetScroll as any
    }
  }
  return { horizontalScrollBar }
})

function getItemKey(item: any) {
  return item.rowKey
}

function onVirtualScroll({ x }: { x: number }) {
  props.onScroll?.({
    currentTarget: exposed.nativeElement,
    scrollLeft: x,
  })
}
</script>

<template>
  <VirtualList
    ref="listRef"
    :full-height="false"
    :prefix-cls="`${tblPrefixCls}-virtual`"
    :styles="listStyles"
    :class="tblPrefixCls"
    :height="staticContext.scrollY"
    :item-height="staticContext.listItemHeight || 24"
    :data="flattenData"
    :item-key="getItemKey"
    :component="staticContext.getComponent?.(['body', 'wrapper'], 'div') || 'div'"
    :scroll-width="tableContext.scrollX as number"
    :direction="tableContext.direction"
    :on-virtual-scroll="onVirtualScroll"
    :on-scroll="staticContext.onScroll"
    :extra-render="extraRender"
  >
    <template #default="{ item, index, style }">
      <BodyLine :data="item" :row-key="item.rowKey" :index="index" :style="style" />
    </template>
  </VirtualList>
</template>
