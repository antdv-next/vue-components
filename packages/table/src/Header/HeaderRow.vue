<script setup lang="ts">
import type { ColumnType } from '../interface'
import type { RowProps } from './interface'
import { clsx } from '@v-c/util'
import { mergeProps } from 'vue'
import Cell from '../Cell/index.vue'
import { useInjectTableContext } from '../context/TableContext'
import { getCellFixedInfo } from '../utils/fixUtil'
import toTag from '../utils/tag'
import { getColumnsKey, omitClassName } from '../utils/valueUtil'
import useResizeHandle from './useResizeHandle'

defineOptions({ name: 'TableHeaderRow' })

const props = defineProps<RowProps>()

// What `headerCell` gets as the `text` of a column without a title
const NO_TITLE = [undefined]

const context = useInjectTableContext()
const getResizeHandle = useResizeHandle()

function getRowColumns() {
  return props.cells.map(cell => cell.column).filter(Boolean) as ColumnType<any>[]
}

function getRowAttrs() {
  const { onHeaderRow, index, classNames, styles } = props
  const rowProps: Record<string, any> | undefined = onHeaderRow?.(getRowColumns(), index)
  return mergeProps(omitClassName(rowProps) as any, {
    class: clsx(classNames?.row, rowProps?.className, rowProps?.class),
    style: {
      ...(styles?.row || {}),
      ...(rowProps?.style || {}),
    },
  })
}

function getCells() {
  const { cells, stickyOffsets, flattenColumns, cellComponent } = props
  const columnsKey = getColumnsKey(getRowColumns())
  // Resize widths are stored by the flattened key (shared with sticky offsets),
  // which differs from the per-row `columnsKey` above once groups are involved.
  const { startColumnResize } = context
  const flattenColumnsKey = startColumnResize ? getColumnsKey(flattenColumns) : undefined

  return cells.map((cell: any, cellIndex: number) => {
    const { key: _key, ...cellProps } = cell
    const { column, colStart, colEnd, colSpan } = cell
    const fixedInfo = getCellFixedInfo(colStart, colEnd, flattenColumns, stickyOffsets)
    const additionalProps = column?.onHeaderCell?.(column) || {}

    // Only a leaf cell spanning exactly one column maps to a single `col`;
    // group headers and merged headers (`colSpan` from the column or
    // `onHeaderCell`) resize through their leaves instead.
    const resizable = !!startColumnResize
      && !!column?.resizable
      && !cell.hasSubColumns
      && (additionalProps.colSpan ?? colSpan ?? 1) === 1

    return {
      key: columnsKey[cellIndex],
      props: {
        ...cellProps,
        children: cell.children ?? NO_TITLE,
        colIndex: colStart ?? cellIndex,
        scope: column.title ? (colSpan > 1 ? 'colgroup' : 'col') : null,
        ellipsis: column.ellipsis,
        align: column.align,
        component: cellComponent,
        prefixCls: context.prefixCls,
        ...fixedInfo,
        additionalProps,
        appendNode: resizable
          ? getResizeHandle(columnsKey[cellIndex], context.prefixCls, (event, headerCell) => {
              startColumnResize!(event, column, flattenColumnsKey![colStart]!, headerCell)
            })
          : undefined,
        rowType: 'header',
      } as any,
    }
  })
}
</script>

<template>
  <component :is="toTag(rowComponent)" v-bind="getRowAttrs()">
    <Cell v-for="cell in getCells()" :key="cell.key" v-bind="cell.props" />
  </component>
</template>
