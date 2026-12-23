<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { CellPropsCache } from '../Body/cellProps'
import type { VirtualCellProps } from './interface'
import { clsx } from '@v-c/util'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { getCellProps } from '../Body/cellProps'
import Cell from '../Cell/index.vue'
import { getColumnWidth } from './cellUtil'
import { useInjectGridContext } from './context'

defineOptions({ name: 'TableVirtualCell' })

const props = defineProps<VirtualCellProps<any>>()

const gridContext = useInjectGridContext()
const cellPropsCache: CellPropsCache = []

const renderNothing = () => null

function getColumnKey() {
  return props.rowInfo.columnsKey.value[props.colIndex]
}

function getMergedCellProps() {
  const {
    rowInfo,
    column,
    colIndex,
    indent,
    index,
    component,
    renderIndex,
    record,
    style,
    className,
    inverse,
    getHeight,
  } = props
  const { render, className: columnClassName, width: colWidth } = column
  const cellColumn = rowInfo.tableContext.cellColumns[colIndex]
  const columnsOffset = gridContext.columnsOffset || []

  const { fixedInfo, appendCellNode, additionalCellProps, hoverRowSpan } = getCellProps(
    rowInfo,
    record,
    column,
    colIndex,
    indent,
    index,
    component,
    undefined,
    undefined,
    cellPropsCache,
  )

  // Another one with each replacement of the data, see `flattenItem`
  void props.flattenItem

  const { style: cellStyle, colSpan = 1, rowSpan = 1 } = additionalCellProps

  const startColIndex = colIndex - 1
  const concatColWidth = getColumnWidth(startColIndex, colSpan, columnsOffset)

  const marginOffset = colSpan > 1 ? (colWidth as number) - concatColWidth : 0

  const normalizedCellStyle = cellStyle && !Array.isArray(cellStyle) && typeof cellStyle === 'object'
    ? cellStyle
    : {}
  const mergedStyle: CSSProperties = {
    ...normalizedCellStyle,
    ...(style || {}),
    flex: `0 0 ${concatColWidth}px`,
    width: `${concatColWidth}px`,
    marginRight: typeof marginOffset === 'number' ? `${marginOffset}px` : marginOffset,
    pointerEvents: 'auto',
  }

  const needHide = inverse
    ? rowSpan <= 1
    : colSpan === 0 || rowSpan === 0 || rowSpan > 1

  if (needHide) {
    mergedStyle.visibility = 'hidden'
  }
  else if (inverse) {
    mergedStyle.height = getStylePxValue(getHeight?.(rowSpan))
  }
  const mergedRender = needHide ? renderNothing : render

  const cellSpan: Record<string, any> = {}
  if (rowSpan === 0 || colSpan === 0) {
    cellSpan.rowSpan = 1
    cellSpan.colSpan = 1
  }

  return {
    className: clsx(columnClassName, className),
    ellipsis: column.ellipsis,
    align: column.align,
    scope: column.rowScope,
    component,
    prefixCls: rowInfo.tableContext.prefixCls,
    record,
    index,
    renderIndex,
    // Same array while an inline `dataIndex: ['a', 'b']` is equal
    dataIndex: cellColumn.dataIndex,
    render: mergedRender,
    column: cellColumn,
    rowType: 'body',
    shouldCellUpdate: column.shouldCellUpdate,
    ...fixedInfo,
    appendNode: appendCellNode,
    hoverRowSpan,
    additionalProps: {
      ...additionalCellProps,
      style: mergedStyle,
      ...cellSpan,
    },
  } as any
}
</script>

<template>
  <Cell :key="getColumnKey()" v-bind="getMergedCellProps()" />
</template>
