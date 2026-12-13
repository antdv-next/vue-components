import type { CSSProperties } from 'vue'
import type { CellPropsCache } from '../Body/BodyRow'
import type { FlattenData } from '../hooks/useFlattenRecords'
import type useRowInfo from '../hooks/useRowInfo'
import type { ColumnType, CustomizeComponent } from '../interface'
import { clsx } from '@v-c/util'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { defineComponent, toRaw } from 'vue'
import { getCellProps } from '../Body/BodyRow'
import Cell from '../Cell'
import { useInjectGridContext } from './context'

export interface VirtualCellProps<RecordType> {
  rowInfo: ReturnType<typeof useRowInfo<RecordType>>
  column: ColumnType<RecordType>
  colIndex: number
  indent: number
  index: number
  component?: CustomizeComponent
  renderIndex: number
  record: RecordType

  style?: CSSProperties
  className?: string

  inverse?: boolean
  getHeight?: (rowSpan: number) => number
  /**
   * Only passed for columns with `onCell`. Replaced together with the table data, so the
   * cell calls `onCell` again even if the record was mutated in place.
   */
  flattenItem?: FlattenData<RecordType>
}

export function getColumnWidth(colIndex: number, colSpan: number, columnsOffset: number[]) {
  const mergedColSpan = colSpan || 1
  return columnsOffset[colIndex + mergedColSpan] - (columnsOffset[colIndex] || 0)
}

const VirtualCell = defineComponent<VirtualCellProps<any>>({
  name: 'TableVirtualCell',
  props: [
    'rowInfo',
    'column',
    'colIndex',
    'indent',
    'index',
    'component',
    'renderIndex',
    'record',
    'style',
    'className',
    'inverse',
    'getHeight',
    'flattenItem',
  ] as any,
  setup(props) {
    const gridContext = useInjectGridContext()
    const cellPropsCache: CellPropsCache = []

    return () => {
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
      } = toRaw(props)
      const { render, className: columnClassName, width: colWidth } = column
      const cellColumn = rowInfo.tableContext.cellColumns[colIndex]
      const columnsOffset = gridContext.columnsOffset || []

      const { key, fixedInfo, appendCellNode, additionalCellProps, hoverRowSpan } = getCellProps(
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
      const mergedRender = needHide ? () => null : render

      const cellSpan: Record<string, any> = {}
      if (rowSpan === 0 || colSpan === 0) {
        cellSpan.rowSpan = 1
        cellSpan.colSpan = 1
      }

      return (
        <Cell
          className={clsx(columnClassName, className)}
          ellipsis={column.ellipsis}
          align={column.align}
          scope={column.rowScope}
          component={component}
          prefixCls={rowInfo.tableContext.prefixCls}
          key={key}
          record={record}
          index={index}
          renderIndex={renderIndex}
          // Same array while an inline `dataIndex: ['a', 'b']` is equal
          dataIndex={cellColumn.dataIndex}
          render={mergedRender}
          column={cellColumn}
          rowType="body"
          shouldCellUpdate={column.shouldCellUpdate}
          {...fixedInfo}
          appendNode={appendCellNode}
          hoverRowSpan={hoverRowSpan}
          additionalProps={{
            ...additionalCellProps,
            style: mergedStyle,
            ...cellSpan,
          }}
        />
      )
    }
  },
})

export default VirtualCell
