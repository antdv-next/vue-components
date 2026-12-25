import type {
  CellType,
  ColumnType,
  CustomizeComponent,
  GetComponentProps,
  StickyOffsets,
} from '../interface'
import type { TableProps } from '../Table'
import { clsx } from '@v-c/util'
import { defineComponent, toRaw } from 'vue'
import Cell from '../Cell'
import { useInjectTableContext } from '../context/TableContext'
import { getCellFixedInfo } from '../utils/fixUtil'
import { getColumnsKey, omitClassName } from '../utils/valueUtil'

export interface RowProps<RecordType> {
  cells: readonly CellType<RecordType>[]
  stickyOffsets: StickyOffsets
  flattenColumns: readonly ColumnType<RecordType>[]
  rowComponent: CustomizeComponent
  cellComponent: CustomizeComponent
  onHeaderRow?: GetComponentProps<readonly ColumnType<RecordType>[]>
  index: number
  classNames: NonNullable<TableProps['classNames']>['header']
  styles: NonNullable<TableProps['styles']>['header']
}

const HeaderRow = defineComponent<RowProps<any>>({
  name: 'TableHeaderRow',
  props: [
    'cells',
    'stickyOffsets',
    'flattenColumns',
    'rowComponent',
    'cellComponent',
    'onHeaderRow',
    'index',
    'classNames',
    'styles',
  ] as any,
  setup(props) {
    const context = useInjectTableContext()
    const { prefixCls } = context

    const stopPropagation = (event: Event) => event.stopPropagation()

    return () => {
      const {
        cells,
        stickyOffsets,
        flattenColumns,
        rowComponent: RowComponent,
        cellComponent: CellComponent,
        onHeaderRow,
        index,
        classNames,
        styles,
      } = toRaw(props)

      let rowProps: Record<string, any> | undefined
      const rowColumns = cells.map(cell => cell.column).filter(Boolean) as ColumnType<any>[]
      if (onHeaderRow) {
        rowProps = onHeaderRow(rowColumns, index)
      }

      const columnsKey = getColumnsKey(rowColumns)
      // Resize widths are stored by the flattened key (shared with sticky offsets),
      // which differs from the per-row `columnsKey` above once groups are involved.
      const { startColumnResize } = context
      const flattenColumnsKey = startColumnResize ? getColumnsKey(flattenColumns) : undefined

      const { renderExpandAll } = context
      const expandColumnIndex = context.expandIconColumnIndex || 0
      let colOffset = 0

      const mergedRowClass = clsx(classNames?.row, rowProps?.className, rowProps?.class)
      const mergedRowStyle = {
        ...(styles?.row || {}),
        ...(rowProps?.style || {}),
      }

      return (
        <RowComponent {...omitClassName(rowProps)} class={mergedRowClass} style={mergedRowStyle}>
          {cells.map((cell: any, cellIndex: number) => {
            const { column, colStart, colEnd, colSpan = 1 } = cell
            const fixedInfo = getCellFixedInfo(colStart, colEnd, flattenColumns, stickyOffsets)
            const additionalProps = column?.onHeaderCell?.(column) || {}
            const mergedColSpan = additionalProps.colSpan ?? colSpan

            let expandAllNode: any
            if (renderExpandAll) {
              // `onHeaderCell` can change the span and shift the following cells of this row
              const mergedColStart = colStart + colOffset
              colOffset += mergedColSpan - colSpan

              if (
                !cell.hasSubColumns
                && mergedColStart <= expandColumnIndex
                && expandColumnIndex < mergedColStart + mergedColSpan
              ) {
                expandAllNode = renderExpandAll(prefixCls)
              }
            }

            // Only a leaf cell spanning exactly one column maps to a single `col`;
            // group headers and merged headers (`colSpan` from the column or
            // `onHeaderCell`) resize through their leaves instead.
            const resizable = !!startColumnResize
              && !!column?.resizable
              && !cell.hasSubColumns
              && mergedColSpan === 1
            const resizeHandle = resizable
              ? (
                  <span
                    class={`${prefixCls}-resize-handle`}
                    onMousedown={(event: MouseEvent) => {
                      const headerCell = (event.currentTarget as HTMLElement).parentElement
                      if (headerCell) {
                        startColumnResize(event, column, flattenColumnsKey![colStart]!, headerCell)
                      }
                    }}
                    onClick={stopPropagation}
                  />
                )
              : undefined
            return (
              <Cell
                {...cell}
                colIndex={colStart ?? cellIndex}
                scope={column.title ? (colSpan > 1 ? 'colgroup' : 'col') : null}
                ellipsis={column.ellipsis}
                align={column.align}
                component={CellComponent}
                prefixCls={prefixCls}
                key={columnsKey[cellIndex]}
                {...fixedInfo}
                additionalProps={additionalProps}
                appendNode={expandAllNode && resizeHandle ? [expandAllNode, resizeHandle] : expandAllNode || resizeHandle}
                rowType="header"
              >
                { cell.children }
              </Cell>
            )
          })}
        </RowComponent>
      )
    }
  },
})

export default HeaderRow
