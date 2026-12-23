<script setup lang="ts">
import type { ColumnType } from '../interface'
import type { CellPropsCache } from './cellProps'
import type { BodyRowProps } from './interface'
import { clsx } from '@v-c/util'
import { mergeProps, ref, toRef, watchEffect } from 'vue'
import Cell from '../Cell/index.vue'
import { provideRowHover } from '../Cell/useHoverState'
import useRowInfo from '../hooks/useRowInfo'
import { computedExpandedClassName } from '../utils/expandUtil'
import toTag from '../utils/tag'
import { omitClassName } from '../utils/valueUtil'
import { getCellProps } from './cellProps'
import ExpandedRow from './ExpandedRow.vue'
import useExpandedContent from './useExpandedContent'
import useRowVersion from './useRowVersion'

defineOptions({ name: 'TableBodyRow', inheritAttrs: false })

const props = defineProps<BodyRowProps<any>>()

// Keep the expanded row mounted after it has been expanded
const expandedRef = ref(false)

const rowIndex = toRef(() => props.index)
const rowInfo = useRowInfo(
  toRef(() => props.record),
  toRef(() => props.rowKey),
  rowIndex,
  toRef(() => props.indent || 0),
)
const { tableContext, rowProps, expanded, rowSupportExpand } = rowInfo
// One hover memo per row, shared by every cell of the row.
provideRowHover(rowIndex, tableContext)
const cellPropsCache: CellPropsCache = []

const { followRow, followCells, followExpandedRow } = useRowVersion(props, rowInfo, cellPropsCache, expandedRef)

watchEffect(() => {
  if (expanded.value) {
    expandedRef.value = true
  }
})

function getExpandedClassName() {
  return computedExpandedClassName(tableContext.expandedRowClassName, props.record, props.index, props.indent || 0)
}

function getRowAttrs() {
  const { className, style, classNames, styles, rowKey, indent = 0 } = props
  const prefixCls = tableContext.prefixCls
  const mergedRowProps = rowProps.value as Record<string, any>
  const expandedClsName = getExpandedClassName()
  followRow()

  const rowPropsStyle = mergedRowProps.style
  return mergeProps(omitClassName(mergedRowProps), {
    'data-row-key': rowKey,
    'class': clsx(
      className,
      `${prefixCls}-row`,
      `${prefixCls}-row-level-${indent}`,
      mergedRowProps.className,
      mergedRowProps.class,
      classNames?.row,
      { [expandedClsName]: indent >= 1 },
    ),
    'style': {
      ...(style || {}),
      ...(typeof rowPropsStyle === 'object' ? rowPropsStyle : {}),
      ...(styles?.row || {}),
    },
  })
}

function getCells() {
  const {
    classNames,
    styles,
    record,
    index,
    renderIndex,
    rowKeys,
    indent = 0,
    cellComponent,
    scopeCellComponent,
    expandedRowInfo,
  } = props
  const { prefixCls, flattenColumns, cellColumns } = tableContext

  const cells = flattenColumns.map((column: ColumnType<any>, colIndex) => {
    const cellColumn = cellColumns[colIndex]
    const CellComponent = column.rowScope ? scopeCellComponent : cellComponent

    const { key, fixedInfo, appendCellNode, additionalCellProps, hoverRowSpan } = getCellProps(
      rowInfo,
      record,
      column,
      colIndex,
      indent,
      index,
      CellComponent,
      rowKeys,
      expandedRowInfo?.offset,
      cellPropsCache,
    )

    return {
      key,
      props: {
        className: clsx(column.className, classNames?.cell),
        style: styles?.cell,
        ellipsis: column.ellipsis,
        align: column.align,
        component: CellComponent,
        prefixCls,
        record,
        index,
        renderIndex,
        // Same array while an inline `dataIndex: ['a', 'b']` is equal
        dataIndex: cellColumn.dataIndex,
        render: column.render,
        shouldCellUpdate: column.shouldCellUpdate,
        scope: column.rowScope ? column.rowScope : column.title ? 'row' : undefined,
        rowType: 'body',
        ...fixedInfo,
        additionalProps: additionalCellProps,
        hoverRowSpan,
        column: cellColumn,
        appendNode: appendCellNode,
      } as any,
    }
  })

  cellPropsCache.length = Math.min(cellPropsCache.length, flattenColumns.length)
  followCells()
  return cells
}

const getExpandedContent = useExpandedContent(tableContext, () => ({
  get record() {
    return props.record
  },
  get index() {
    return props.index
  },
  get indent() {
    return props.indent || 0
  },
  get expanded() {
    return expanded.value
  },
}))

/** A list for `v-for`: a `v-if` would leave a placeholder below each row. */
function getExpandedRows() {
  followExpandedRow()
  if (!rowSupportExpand.value || !(tableContext.forceRender || expandedRef.value || expanded.value)) {
    return []
  }
  const { prefixCls } = tableContext
  const { indent = 0, expandedRowInfo } = props
  return [{
    key: `expanded-row-${props.rowKey}`,
    expanded: expanded.value,
    className: clsx(
      `${prefixCls}-expanded-row`,
      `${prefixCls}-expanded-row-level-${indent + 1}`,
      getExpandedClassName(),
    ),
    colSpan: expandedRowInfo?.colSpan ?? tableContext.flattenColumns.length,
    content: getExpandedContent(),
  }]
}
</script>

<template>
  <component :is="toTag(rowComponent)" v-bind="getRowAttrs()">
    <Cell v-for="cell in getCells()" :key="cell.key" v-bind="cell.props" />
  </component>
  <ExpandedRow
    v-for="row in getExpandedRows()"
    :key="row.key"
    :expanded="row.expanded"
    :class-name="row.className"
    :prefix-cls="tableContext.prefixCls"
    :component="rowComponent"
    :cell-component="cellComponent"
    :col-span="row.colSpan"
    :sticky-offset="expandedRowInfo?.sticky"
    :is-empty="false"
    :content="row.content"
  />
</template>
