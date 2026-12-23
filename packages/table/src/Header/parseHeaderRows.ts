import type { CellType, ColumnGroupType, ColumnsType, TableProps } from '../interface'
import { clsx } from '@v-c/util'

export default function parseHeaderRows<RecordType>(
  rootColumns: ColumnsType<RecordType>,
  classNames: NonNullable<TableProps['classNames']>['header'],
  styles: NonNullable<TableProps['styles']>['header'],
): CellType<RecordType>[][] {
  const rows: CellType<RecordType>[][] = []

  function fillRowCells(
    columns: ColumnsType<RecordType>,
    colIndex: number,
    rowIndex: number = 0,
  ): number[] {
    rows[rowIndex] = rows[rowIndex] || []

    let currentColIndex = colIndex
    const colSpans: number[] = columns.filter(Boolean).map((column) => {
      const cell: any = {
        key: column.key,
        className: clsx(column.className, classNames?.cell) || '',
        style: styles?.cell,
        children: column.title,
        column,
        colStart: currentColIndex,
      }

      let colSpan = 1

      const subColumns = (column as ColumnGroupType<RecordType>).children
      if (subColumns && subColumns.length > 0) {
        colSpan = fillRowCells(subColumns, currentColIndex, rowIndex + 1).reduce(
          (total, count) => total + count,
          0,
        )
        cell.hasSubColumns = true
      }

      if ('colSpan' in column) {
        colSpan = (column as any).colSpan
      }

      if ('rowSpan' in column) {
        cell.rowSpan = (column as any).rowSpan
      }

      cell.colSpan = colSpan
      cell.colEnd = cell.colStart + colSpan - 1
      rows[rowIndex].push(cell)

      currentColIndex += colSpan
      return colSpan
    })

    return colSpans
  }

  fillRowCells(rootColumns, 0)

  const rowCount = rows.length
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
    rows[rowIndex].forEach((cell: any) => {
      if (!('rowSpan' in cell) && !cell.hasSubColumns) {
        cell.rowSpan = rowCount - rowIndex
      }
    })
  }

  return rows
}
