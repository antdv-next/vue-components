import type { CSSProperties, Ref } from 'vue'
import type { FlattenData } from '../hooks/useFlattenRecords'
import type { ColumnType, CustomizeComponent, Key, TableProps } from '../interface'

export interface BodyRowProps<RecordType> {
  record: RecordType
  index: number
  renderIndex: number
  className?: string
  style?: CSSProperties
  classNames: NonNullable<TableProps['classNames']>['body']
  styles: NonNullable<TableProps['styles']>['body']
  rowComponent: CustomizeComponent
  cellComponent: CustomizeComponent
  scopeCellComponent: CustomizeComponent
  indent?: number
  rowKey: string | number
  rowKeys?: (string | number)[]
  expandedRowInfo?: {
    offset: number
    colSpan: number
    sticky: number
  }
  /** Stable ref to the row list; its value is replaced whenever the table data is. */
  flattenData?: Ref<FlattenData<RecordType>[]>
}

export interface ExpandedRowProps {
  prefixCls: string
  component: CustomizeComponent
  cellComponent: CustomizeComponent
  className: string
  expanded: boolean
  /** Anything that `useRenderNode` takes. */
  content?: any
  colSpan: number
  isEmpty?: boolean
  stickyOffset?: number
}

export interface BodyProps<RecordType = any> {
  data: readonly RecordType[]
  measureColumnWidth: boolean
}

export interface MeasureCellProps {
  columnKey: Key
  onColumnResize: (key: Key, width: number) => void
  title?: any
}

export interface MeasureRowProps {
  prefixCls: string
  onColumnResize: (key: Key, width: number) => void
  columnsKey: Key[]
  columns: readonly ColumnType<any>[]
}
