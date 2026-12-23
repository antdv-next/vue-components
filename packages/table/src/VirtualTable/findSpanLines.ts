import type { ExtraRenderInfo } from '@v-c/virtual-list'
import type { CSSProperties } from 'vue'
import type { FlattenData } from '../hooks/useFlattenRecords'
import type { ColumnType } from '../interface'
import { getStylePxValue } from '@v-c/util/dist/props-util'

/** Props of `BodyLine`. */
export interface SpanLine {
  data: FlattenData<any>
  rowKey: string | number
  index: number
  style: CSSProperties
  getHeight: (rowSpan: number) => number
}

function getRowSpan({ onCell }: ColumnType<any>, index: number, rawData: FlattenData<any>[]): number {
  if (onCell) {
    const cellProps = onCell(rawData[index]?.record, index) as any
    return cellProps?.rowSpan ?? 1
  }
  return 1
}

/**
 * The rows with a cell that spans others, as far as those are visible: they are shown once
 * more on top of the list, which may not have the row itself.
 */
export default function findSpanLines(
  info: Pick<ExtraRenderInfo, 'start' | 'end' | 'getSize' | 'offsetY'>,
  flattenColumns: readonly ColumnType<any>[],
  rawData: FlattenData<any>[],
): SpanLine[] {
  const { start, end, getSize } = info

  if (end < 0) {
    return []
  }
  let firstRowSpanColumns = flattenColumns.filter(
    column => getRowSpan(column, start, rawData) === 0,
  )

  let startIndex = start
  for (let i = start; i >= 0; i -= 1) {
    firstRowSpanColumns = firstRowSpanColumns.filter(column => getRowSpan(column, i, rawData) === 0)

    if (!firstRowSpanColumns.length) {
      startIndex = i
      break
    }
  }

  let lastRowSpanColumns = flattenColumns.filter(
    column => getRowSpan(column, end, rawData) !== 1,
  )

  let endIndex = end
  for (let i = end; i < rawData.length; i += 1) {
    lastRowSpanColumns = lastRowSpanColumns.filter(column => getRowSpan(column, i, rawData) !== 1)

    if (!lastRowSpanColumns.length) {
      endIndex = Math.max(i - 1, end)
      break
    }
  }

  const spanLines: number[] = []
  for (let i = startIndex; i <= endIndex; i += 1) {
    const item = rawData[i]
    if (!item) {
      continue
    }

    if (flattenColumns.some(column => getRowSpan(column, i, rawData) > 1)) {
      spanLines.push(i)
    }
  }

  return spanLines.map((index) => {
    const item = rawData[index]!
    const rowKey = item.rowKey

    const getHeight = (rowSpan: number) => {
      const endItemIndex = index + rowSpan - 1
      const endItem = rawData[endItemIndex]

      if (!endItem || !endItem.record) {
        // clamp to the last available row, or fallback to default height
        const safeEndIndex = Math.min(endItemIndex, rawData.length - 1)
        const safeEndItem = rawData[safeEndIndex]

        const endItemKey = safeEndItem.rowKey
        const sizeInfo = getSize(rowKey, endItemKey)
        return sizeInfo.bottom - sizeInfo.top
      }

      const endItemKey = endItem.rowKey
      const sizeInfo = getSize(rowKey, endItemKey)
      return sizeInfo.bottom - sizeInfo.top
    }

    return {
      data: item,
      rowKey,
      index,
      style: {
        top: getStylePxValue(-info.offsetY + getSize(rowKey).top),
      },
      getHeight,
    }
  })
}
