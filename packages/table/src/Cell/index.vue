<script setup lang="ts">
import type { ComputedRef, CSSProperties } from 'vue'
import type { CellContent } from './content'
import type { CellProps } from './interface'
import { clsx } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { computed, mergeProps, toRaw } from 'vue'
import { useInjectPerfContext } from '../context/PerfContext'
import { useInjectTableContext } from '../context/TableContext'
import { callHandler } from '../utils/eventUtil'
import { omitClassName } from '../utils/valueUtil'
import { getTitleFromCellRenderChildren } from './content'
import useCellContent from './useCellContent'
import useHoverState from './useHoverState'
import useRenderCell from './useRenderCell'

defineOptions({ name: 'TableCell' })

const slots = defineSlots<{ default?: () => any, appendNode?: () => any }>()

// Just the names: there are more cells than anything else, and each Boolean would be cast
const props = defineProps([
  'prefixCls',
  'className',
  'style',
  'record',
  'index',
  'colIndex',
  'renderIndex',
  'dataIndex',
  'render',
  'component',
  'children',
  'colSpan',
  'rowSpan',
  'hoverRowSpan',
  'scope',
  'ellipsis',
  'align',
  'shouldCellUpdate',
  'column',
  'fixStart',
  'fixEnd',
  'fixedStartShadow',
  'fixedEndShadow',
  'offsetFixedStartShadow',
  'offsetFixedEndShadow',
  'zIndex',
  'zIndexReverse',
  'allColsFixedLeft',
  'appendNode',
  'additionalProps',
  'rowType',
  'isSticky',
]) as CellProps<any>

const EMPTY_PROPS: Record<string, any> = {}

const tableContext = useInjectTableContext()
const perfRecord = useInjectPerfContext()
const [getHovering, onHover] = useHoverState(tableContext)
const readContent = useCellContent(props, slots, tableContext, perfRecord)

// Computed, so scrolling re-renders a cell only when its shadow shows or hides. Created
// on demand: just the cells next to the scrolling columns can have a shadow.
let startShadowMemo: ComputedRef<boolean> | undefined
let endShadowMemo: ComputedRef<boolean> | undefined

function showFixStartShadow() {
  startShadowMemo ??= computed(() => {
    const [absScroll = 0] = tableContext.scrollInfo || []
    return absScroll - (props.offsetFixedStartShadow || 0) >= 1
  })
  return startShadowMemo.value
}

function showFixEndShadow() {
  endShadowMemo ??= computed(() => {
    const [absScroll = 0, scrollRange = 0] = tableContext.scrollInfo || []
    return scrollRange - absScroll - (props.offsetFixedEndShadow || 0) > 1
  })
  return endShadowMemo.value
}

function getSpans({ legacyCellProps }: CellContent) {
  const { additionalProps = EMPTY_PROPS, colSpan, rowSpan, hoverRowSpan } = toRaw(props)
  const mergedRowSpan: number = legacyCellProps?.rowSpan ?? additionalProps.rowSpan ?? rowSpan ?? 1
  return {
    colSpan: (legacyCellProps?.colSpan ?? additionalProps.colSpan ?? colSpan ?? 1) as number,
    rowSpan: mergedRowSpan,
    hoverRowSpan: legacyCellProps?.rowSpan ?? hoverRowSpan ?? mergedRowSpan,
  }
}

/** The rows that the cell covers, of its last render. */
let mergedHoverRowSpan = 1

function onMouseEnter(event: MouseEvent) {
  const { record, index, additionalProps } = toRaw(props)
  if (record) {
    onHover(index!, index! + mergedHoverRowSpan - 1)
  }
  // For `onMouseEnter` / `onMouseLeave`, the names React uses: to Vue they are not the native
  // events. It does call `onMouseenter` / `onMouseleave`, which are spread onto the cell.
  callHandler(additionalProps?.onMouseEnter, event)
}

function isMovingInRow(event?: MouseEvent) {
  const row = (event?.currentTarget as Element | null | undefined)?.parentElement
  const target = event?.relatedTarget
  return !!row && target instanceof Node && target !== row && row.contains(target)
}

function onMouseLeave(event: MouseEvent) {
  const { record, additionalProps } = toRaw(props)
  if (record) {
    // The browser reports leaving a cell before entering the next one, and Vue renders in
    // between. Within a row, the next cell hovers the same row again, so give it the
    // chance to: a deferred reset is dropped by the next `onHover`.
    onHover(-1, -1, isMovingInRow(event))
  }
  callHandler(additionalProps?.onMouseLeave, event)
}

/** Returns `undefined` for a cell that another one covers. */
function getCellAttrs(content: CellContent, hasAppend: boolean): Record<string, any> | undefined {
  const { rawChildNode, legacyCellProps } = content
  const spans = getSpans(content)
  if (spans.colSpan === 0 || spans.rowSpan === 0) {
    return undefined
  }
  mergedHoverRowSpan = spans.hoverRowSpan

  const {
    ellipsis,
    scope,
    prefixCls,
    className,
    style,
    align,
    index,
    rowType,
    fixStart,
    fixEnd,
    fixedStartShadow,
    fixedEndShadow,
    zIndex,
    zIndexReverse,
    additionalProps = EMPTY_PROPS,
    isSticky,
  } = toRaw(props)
  const cellPrefixCls = `${prefixCls}-cell`
  const isFixStart = typeof fixStart === 'number' && !tableContext.allColumnsFixedLeft
  const isFixEnd = typeof fixEnd === 'number' && !tableContext.allColumnsFixedLeft

  const fixedStyle: CSSProperties = {}
  if (isFixStart) {
    fixedStyle.insetInlineStart = getStylePxValue(fixStart)
    fixedStyle['--z-offset' as any] = zIndex
    fixedStyle['--z-offset-reverse' as any] = zIndexReverse
  }
  if (isFixEnd) {
    fixedStyle.insetInlineEnd = getStylePxValue(fixEnd)
    fixedStyle['--z-offset' as any] = zIndex
    fixedStyle['--z-offset-reverse' as any] = zIndexReverse
  }

  const hovering = getHovering(index!, spans.hoverRowSpan)

  const title = additionalProps.title ?? getTitleFromCellRenderChildren({
    rowType,
    ellipsis,
    children: rawChildNode,
  })

  const isFixed = isFixStart || isFixEnd
  const mergedClassName = clsx(
    cellPrefixCls,
    className,
    {
      [`${cellPrefixCls}-fix`]: isFixed,
      [`${cellPrefixCls}-fix-start`]: isFixStart,
      [`${cellPrefixCls}-fix-end`]: isFixEnd,
      [`${cellPrefixCls}-fix-start-shadow`]: fixedStartShadow,
      [`${cellPrefixCls}-fix-start-shadow-show`]: fixedStartShadow && isFixStart && showFixStartShadow(),
      [`${cellPrefixCls}-fix-end-shadow`]: fixedEndShadow,
      [`${cellPrefixCls}-fix-end-shadow-show`]: fixedEndShadow && isFixed && showFixEndShadow(),
      [`${cellPrefixCls}-ellipsis`]: ellipsis,
      [`${cellPrefixCls}-with-append`]: hasAppend,
      [`${cellPrefixCls}-fix-sticky`]: isFixed && isSticky,
      [`${cellPrefixCls}-row-hover`]: !legacyCellProps && hovering,
    },
    additionalProps.className || additionalProps.class,
    legacyCellProps?.className,
  )

  const alignStyle: CSSProperties = {}
  if (align) {
    alignStyle.textAlign = align as any
  }

  const mergedStyle: CSSProperties = {
    ...legacyCellProps?.style,
    ...fixedStyle,
    ...alignStyle,
    ...additionalProps.style,
    ...style,
  }

  const attrs = {
    class: mergedClassName,
    style: mergedStyle,
    title,
    scope,
    onMouseenter: tableContext.rowHoverable ? onMouseEnter : undefined,
    onMouseleave: tableContext.rowHoverable ? onMouseLeave : undefined,
    colSpan: spans.colSpan !== 1 ? spans.colSpan : null,
    rowSpan: spans.rowSpan !== 1 ? spans.rowSpan : null,
  }
  return legacyCellProps || Object.keys(additionalProps).length
    ? mergeProps(omitClassName(legacyCellProps) as any, omitClassName(additionalProps), attrs)
    : attrs
}

const renderCell = useRenderCell(props, slots, readContent, getCellAttrs)

// ======================== Vapor =========================
const renderNode = useRenderNode()

function isShown() {
  const spans = getSpans(readContent())
  return spans.colSpan !== 0 && spans.rowSpan !== 0
}
</script>

<template>
  <component :is="renderCell()" v-if="renderCell" />
  <component
    :is="component || 'td'"
    v-else-if="isShown()"
    v-bind="getCellAttrs(readContent(), !!appendNode)"
  >
    <component :is="renderNode(appendNode)" v-if="appendNode" />
    <span v-if="ellipsis && (fixedStartShadow || fixedEndShadow)" :class="`${prefixCls}-cell-content`">
      <component :is="readContent().node" />
    </span>
    <component :is="readContent().node" v-else />
  </component>
</template>
