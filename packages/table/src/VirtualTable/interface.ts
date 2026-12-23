import type { CSSProperties } from 'vue'
import type { FlattenData } from '../hooks/useFlattenRecords'
import type useRowInfo from '../hooks/useRowInfo'
import type { ColumnType, CustomizeComponent, OnCustomizeScroll, ScrollConfig, TableProps } from '../interface'

export interface GridProps<RecordType = any> {
  data: RecordType[]
  onScroll: OnCustomizeScroll
}

export interface GridRef {
  scrollLeft: number
  nativeElement: HTMLDivElement
  scrollTo: (scrollConfig: ScrollConfig) => void
}

export interface BodyLineProps<RecordType = any> {
  data: FlattenData<RecordType>
  index: number
  className?: string
  style?: CSSProperties
  rowKey: string | number
  extra?: boolean
  getHeight?: (rowSpan: number) => number
}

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

export interface VirtualTableProps<RecordType = any> extends Omit<TableProps<RecordType>, 'scroll'> {
  listItemHeight?: number
  scroll: { x?: number, y?: number }
}
