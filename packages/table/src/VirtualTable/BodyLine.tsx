import type { CSSProperties } from 'vue'
import type { FlattenData } from '../hooks/useFlattenRecords'
import { clsx } from '@v-c/util'
import { computed, defineComponent, toRaw } from 'vue'
import Cell from '../Cell'
import { provideRowHover } from '../Cell/useHoverState'
import useRowInfo from '../hooks/useRowInfo'
import { computedExpandedClassName } from '../utils/expandUtil'
import { omitClassName } from '../utils/valueUtil'
import { useInjectStaticContext } from './context'
import VirtualCell from './VirtualCell'

export interface BodyLineProps<RecordType = any> {
  data: FlattenData<RecordType>
  index: number
  className?: string
  style?: CSSProperties
  rowKey: string | number
  extra?: boolean
  getHeight?: (rowSpan: number) => number
}

const BodyLine = defineComponent<BodyLineProps<any>>({
  name: 'TableBodyLine',
  props: ['data', 'index', 'className', 'style', 'rowKey', 'extra', 'getHeight'] as any,
  setup(props) {
    const staticContext = useInjectStaticContext()

    const rowIndex = computed(() => props.index)
    const rowInfo = useRowInfo(
      computed(() => props.data?.record),
      computed(() => props.rowKey),
      rowIndex,
      computed(() => props.data?.indent || 0),
    )
    // Virtual rows render BodyLine instead of BodyRow, so they must provide the
    // same per-row hover memo; otherwise rowSpan=1 cells never hover.
    provideRowHover(rowIndex, rowInfo.tableContext)

    return () => {
      const { data, index, className, rowKey, style, extra, getHeight } = toRaw(props)
      const { record, indent, index: renderIndex } = data

      const tableContext = rowInfo.tableContext
      const RowComponent = staticContext.getComponent?.(['body', 'row'], 'div') || 'div'
      const CellComponent = staticContext.getComponent?.(['body', 'cell'], 'div') || 'div'

      const { rowSupportExpand, expanded, rowProps } = rowInfo
      const expandedRowRender = tableContext.expandedRowRender
      const expandedRowClassName = tableContext.expandedRowClassName
      const forceRender = tableContext.forceRender

      let expandRowNode: any
      // `extra` lines are the absolutely positioned overlay for `rowSpan` cells,
      // they must not render the expanded content a second time.
      if (!extra && rowSupportExpand.value && (forceRender || expanded.value)) {
        const expandContent = expandedRowRender(record, index, indent + 1, expanded.value)
        const expandedClsName = computedExpandedClassName(
          expandedRowClassName,
          record,
          index,
          indent,
        )

        let additionalProps: Record<string, any> = {}
        if (tableContext.fixColumn) {
          additionalProps = {
            style: {
              ['--virtual-width' as any]: `${tableContext.componentWidth}px`,
            },
          }
        }

        const rowCellCls = `${tableContext.prefixCls}-expanded-row-cell`

        expandRowNode = (
          <RowComponent
            class={clsx(
              `${tableContext.prefixCls}-expanded-row`,
              `${tableContext.prefixCls}-expanded-row-level-${indent + 1}`,
              expandedClsName,
            )}
            style={{ display: expanded.value ? undefined : 'none' }}
          >
            <Cell
              component={CellComponent}
              prefixCls={tableContext.prefixCls}
              className={clsx(rowCellCls, { [`${rowCellCls}-fixed`]: tableContext.fixColumn })}
              additionalProps={additionalProps}
              // A prop, not a slot: the content memo of Cell can't see a slot change
              children={expandContent}
            />
          </RowComponent>
        )
      }

      const rowStyle: CSSProperties = {
        ...(style || {}),
        width: typeof tableContext.scrollX === 'number' ? `${tableContext.scrollX}px` : (tableContext.scrollX as any),
      }

      if (extra) {
        rowStyle.position = 'absolute'
        rowStyle.pointerEvents = 'none'
      }
      const rowPropsStyle = rowProps.value?.style
      const mergedRowStyle = {
        ...rowStyle,
        ...(typeof rowPropsStyle === 'object' ? rowPropsStyle : {}),
      }
      // rc-table#1487 / #1482: thread `classNames.body.row|cell` and
      // `styles.body.row|cell` plus `expandedRowClassName` into the virtual
      // BodyLine so virtual-mode tables get the same semantic targets as
      // the regular table.
      const expandedClsName = (tableContext as any)?.expandedRowClassName?.(record, index, indent)
      const tableClassNames = (tableContext as any).classNames
      const tableStyles = (tableContext as any).styles
      const rowNode = (
        <RowComponent
          {...omitClassName(rowProps.value)}
          data-row-key={rowKey}
          class={clsx(
            className,
            `${tableContext.prefixCls}-row`,
            rowProps.value?.className,
            rowProps.value?.class,
            tableClassNames?.body?.row,
            {
              [expandedClsName]: indent >= 1 && expandedClsName,
              [`${tableContext.prefixCls}-row-extra`]: extra,
            },
          )}
          style={{ ...mergedRowStyle, ...tableStyles?.body?.row }}
        >
          {tableContext.flattenColumns.map((column, colIndex) => {
            return (
              <VirtualCell
                key={colIndex}
                component={CellComponent}
                rowInfo={rowInfo}
                column={column}
                colIndex={colIndex}
                indent={indent}
                index={index}
                renderIndex={renderIndex}
                record={record}
                inverse={extra}
                getHeight={getHeight}
                className={tableClassNames?.body?.cell}
                style={tableStyles?.body?.cell}
                flattenItem={column.onCell ? data : undefined}
              />
            )
          })}
        </RowComponent>
      )

      if (rowSupportExpand.value) {
        return (
          <div>
            {rowNode}
            {expandRowNode}
          </div>
        )
      }

      return rowNode
    }
  },
})

export default BodyLine
