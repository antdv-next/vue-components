import type { CellType, ColumnsType, ColumnType, CustomizeComponent, GetComponentProps, StickyOffsets, TableProps } from '../interface'

export interface HeaderProps<RecordType = any> {
  columns: ColumnsType<RecordType>
  flattenColumns: readonly ColumnType<RecordType>[]
  stickyOffsets: StickyOffsets
  onHeaderRow?: GetComponentProps<readonly ColumnType<RecordType>[]>
}

export interface RowProps<RecordType = any> {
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
