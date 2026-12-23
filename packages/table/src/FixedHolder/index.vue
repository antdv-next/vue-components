<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { HeaderProps } from '../Header/interface'
import type { ColumnType } from '../interface'
import type { FixedHeaderProps } from './interface'
import { clsx } from '@v-c/util'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { computed, onBeforeUnmount, onMounted, ref, toRef } from 'vue'
import ColGroup from '../ColGroup.vue'
import { useInjectTableContext } from '../context/TableContext'
import toTag from '../utils/tag'
import useColumnWidth from './useColumnWidth'

defineOptions({ name: 'TableFixedHolder' })

// Without `onHeaderRow`, which gets here but not to the header
const props = withDefaults(defineProps<Omit<FixedHeaderProps, 'onHeaderRow'>>(), { scrollX: undefined })

defineSlots<{ default?: (props: Pick<HeaderProps<any>, 'columns' | 'flattenColumns' | 'stickyOffsets'>) => any }>()

const context = useInjectTableContext()
const scrollRef = ref<HTMLDivElement | null>(null)

defineExpose({
  nativeElement: scrollRef,
})

const combinationScrollBarSize = computed(() => {
  return context.isSticky && !props.fixHeader ? 0 : context.scrollbarSize
})
const mergedColumnWidth = useColumnWidth(toRef(() => props.colWidths), toRef(() => props.columCount))

const isColGroupEmpty = computed(() => {
  const widths = mergedColumnWidth.value
  const noWidth = !widths || !widths.length || widths.every(w => !w)
  return props.noData || noWidth
})

function getScrollBarColumn(): ColumnType<unknown> & { scrollbar: true } {
  const lastColumn = props.flattenColumns[props.flattenColumns.length - 1]
  return {
    fixed: lastColumn?.fixed,
    scrollbar: true,
    onHeaderCell: () => ({
      class: `${context.prefixCls}-cell-scrollbar`,
    }) as any,
  }
}

const columnsWithScrollbar = computed(() =>
  combinationScrollBarSize.value ? [...props.columns, getScrollBarColumn()] : props.columns,
)

const flattenColumnsWithScrollbar = computed(() =>
  combinationScrollBarSize.value ? [...props.flattenColumns, getScrollBarColumn()] : props.flattenColumns,
)

const headerStickyOffsets = computed(() => {
  const { start, end } = props.stickyOffsets
  return {
    ...props.stickyOffsets,
    start,
    end: [...end.map(width => width + combinationScrollBarSize.value), 0],
    isSticky: context.isSticky,
  }
})

function getColGroupProps() {
  return isColGroupEmpty.value
    ? {
        colWidths: props.flattenColumns.map(({ width }) => width!),
        columns: props.flattenColumns,
      }
    : {
        colWidths: [...(mergedColumnWidth.value || []), combinationScrollBarSize.value],
        columCount: props.columCount + 1,
        columns: flattenColumnsWithScrollbar.value,
      }
}

function onWheel(event: WheelEvent) {
  const currentTarget = event.currentTarget as HTMLDivElement
  const { deltaX } = event
  if (deltaX) {
    const { scrollLeft, scrollWidth, clientWidth } = currentTarget
    const maxScrollWidth = scrollWidth - clientWidth
    let nextScroll = scrollLeft + deltaX

    if (props.direction === 'rtl') {
      nextScroll = Math.max(-maxScrollWidth, nextScroll)
      nextScroll = Math.min(0, nextScroll)
    }
    else {
      nextScroll = Math.min(maxScrollWidth, nextScroll)
      nextScroll = Math.max(0, nextScroll)
    }

    props.onScroll({
      currentTarget,
      scrollLeft: nextScroll,
    })
    event.preventDefault()
  }
}

onMounted(() => {
  scrollRef.value?.addEventListener('wheel', onWheel, { passive: false })
})

onBeforeUnmount(() => {
  scrollRef.value?.removeEventListener('wheel', onWheel)
})

function getStyle(): CSSProperties {
  return {
    overflow: 'hidden',
    ...(context.isSticky ? { top: getStylePxValue(props.stickyTopOffset), bottom: getStylePxValue(props.stickyBottomOffset) } : {}),
    ...props.style,
  }
}
</script>

<template>
  <div
    ref="scrollRef"
    :style="getStyle()"
    :class="clsx(className, stickyClassName)"
  >
    <component
      :is="toTag(context.getComponent(['header', 'table'], 'table'))"
      :style="{
        tableLayout,
        minWidth: '100%',
        width: typeof scrollX === 'number' ? `${scrollX}px` : scrollX as any,
      }"
    >
      <ColGroup v-bind="getColGroupProps()" />
      <slot
        :columns="columnsWithScrollbar"
        :flatten-columns="flattenColumnsWithScrollbar"
        :sticky-offsets="headerStickyOffsets"
      />
    </component>
  </div>
</template>
