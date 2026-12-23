export function getColumnWidth(colIndex: number, colSpan: number, columnsOffset: number[]) {
  const mergedColSpan = colSpan || 1
  return columnsOffset[colIndex + mergedColSpan] - (columnsOffset[colIndex] || 0)
}
