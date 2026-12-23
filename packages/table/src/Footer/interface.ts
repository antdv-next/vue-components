import type { CSSProperties } from 'vue'
import type { AlignType, ColumnType, StickyOffsets } from '../interface'

export interface SummaryCellProps {
  className?: string
  index: number
  colSpan?: number
  rowSpan?: number
  align?: AlignType
}

export interface FooterRowProps {
  className?: string
  style?: CSSProperties
  onClick?: (event: MouseEvent) => void
}

export interface SummaryProps {
  fixed?: boolean | 'top' | 'bottom'
}

type FlattenColumns<RecordType> = readonly (ColumnType<RecordType> & { scrollbar?: boolean })[]

export interface FooterProps<RecordType = any> {
  stickyOffsets: StickyOffsets
  flattenColumns: FlattenColumns<RecordType>
}
