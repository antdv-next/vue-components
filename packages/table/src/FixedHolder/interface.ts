import type { CSSProperties } from 'vue'
import type { HeaderProps } from '../Header/interface'
import type { Direction, TableLayout } from '../interface'

export interface FixedHeaderProps<RecordType = any> extends HeaderProps<RecordType> {
  className: string
  style?: CSSProperties
  noData: boolean
  maxContentScroll: boolean
  colWidths: readonly number[]
  columCount: number
  direction: Direction
  fixHeader: boolean
  stickyTopOffset?: number
  stickyBottomOffset?: number
  stickyClassName?: string
  scrollX?: number | string | true
  tableLayout?: TableLayout
  onScroll: (info: { currentTarget: HTMLDivElement, scrollLeft?: number }) => void
}
