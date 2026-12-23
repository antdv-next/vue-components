import type { Slots } from 'vue'
import type { TableContextProps } from '../context/TableContext'
import type { CellType, ColumnType, DataIndex } from '../interface'
import type { CellProps } from './interface'
import { isNonNullable, warning } from '@v-c/util'
import getValue from '@v-c/util/dist/utils/get'
import { filterNodes, getNodeText, isRenderCell } from './nodes'

export interface CellContent {
  rawChildNode: any
  legacyCellProps: CellType<any> | undefined
  /** `rawChildNode` for the template, only in Vapor. */
  node?: any
}

export function getTitleFromCellRenderChildren({
  ellipsis,
  rowType,
  children,
}: Pick<CellProps<any>, 'ellipsis' | 'rowType' | 'children'>) {
  const ellipsisConfig = ellipsis === true ? { showTitle: true } : ellipsis
  const showTitle = !!(ellipsisConfig && typeof ellipsisConfig === 'object' && ellipsisConfig.showTitle)
  if (ellipsisConfig && (showTitle || rowType === 'header')) {
    return getNodeText(Array.isArray(children) ? filterNodes(children)[0] : children)
  }
  return undefined
}

function resolveCellRender<RecordType>({
  record,
  dataIndex,
  renderIndex,
  children,
  render,
  perfRecord,
}: {
  record: RecordType | undefined
  dataIndex: DataIndex<RecordType> | undefined
  renderIndex: number
  children: any
  render?: ColumnType<RecordType>['render']
  perfRecord?: { renderWithProps: boolean }
}): [any, CellType<RecordType>?] | [any] {
  if (isNonNullable(children)) {
    return [children]
  }

  const path
    = dataIndex === null || dataIndex === undefined || dataIndex === ''
      ? []
      : Array.isArray(dataIndex)
        ? dataIndex
        : [dataIndex]

  const value: any = getValue(record as any, path as any)
  let returnChildNode = value
  let returnCellProps: CellType<RecordType> | undefined

  if (render) {
    const renderData = render(value, record as RecordType, renderIndex)
    if (isRenderCell<RecordType>(renderData)) {
      if (process.env.NODE_ENV !== 'production') {
        warning(
          false,
          '`columns.render` return cell props is deprecated with perf issue, please use `onCell` instead.',
        )
      }
      returnChildNode = renderData.props?.children ?? renderData.children
      returnCellProps = renderData.props
      if (perfRecord) {
        perfRecord.renderWithProps = true
      }
    }
    else {
      returnChildNode = renderData
    }
  }

  return [returnChildNode, returnCellProps] as [any, CellType<RecordType>?] | [any]
}

function getRenderIndex({ renderIndex, index }: CellProps<any>): number {
  return renderIndex ?? index ?? 0
}

export function renderContent(
  props: CellProps<any>,
  slots: Slots,
  perfRecord?: { renderWithProps: boolean },
  readIndex = getRenderIndex,
): CellContent {
  const { record, dataIndex, render, children } = props
  const [rawChildNode, legacyCellProps] = resolveCellRender({
    record,
    dataIndex,
    renderIndex: readIndex(props),
    // A function is what a title has to be in Vapor, where it is shown in the measure row too
    children: (typeof children === 'function' ? children() : children) ?? slots.default?.(),
    render,
    perfRecord,
  })
  return { rawChildNode, legacyCellProps }
}

export function getRenderCell(props: CellProps<any>, tableContext: TableContextProps) {
  if (!props.column) {
    return undefined
  }
  return props.rowType === 'header'
    ? tableContext.headerCell
    : props.rowType === 'body'
      ? tableContext.bodyCell
      : undefined
}

/** Returns `undefined` when `bodyCell` / `headerCell` leaves the cell as it is. */
export function renderCustomContent(
  props: CellProps<any>,
  tableContext: TableContextProps,
  getText: () => any,
  lazyIndex = false,
) {
  const renderCell = getRenderCell(props, tableContext) as ((ctx: any) => any) | undefined
  if (!renderCell) {
    return undefined
  }
  // In the body `column` is reactive and stays the same object, see `useCellColumns`.
  // The header gets a new one with each column update, for just one cell per column.
  const { column, record, rowType } = props
  const isHeader = rowType === 'header'
  const getIndex = () => isHeader ? (props.colIndex ?? 0) : getRenderIndex(props)
  const context: Record<string, any> = {
    column,
    index: lazyIndex ? undefined : getIndex(),
    // Read lazily: inline columns come with a new `render`, which often returns a new
    // node. That only matters to a `bodyCell` that uses `text`.
    get text() {
      return getText()
    },
  }
  if (lazyIndex) {
    Object.defineProperty(context, 'index', { get: getIndex })
  }
  if (!isHeader) {
    context.record = record
  }
  const node = renderCell(context)
  if (Array.isArray(node)) {
    const filteredNodes = filterNodes(node)
    return filteredNodes.length > 0 ? filteredNodes : undefined
  }
  return node ?? undefined
}
