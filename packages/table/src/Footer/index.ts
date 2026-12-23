import type { DefineComponent } from 'vue'
import type { FooterRowProps, SummaryCellProps } from './interface'
import Cell from './Cell.vue'
import Footer from './Footer.vue'
import Row from './Row.vue'
import Summary from './Summary.vue'

export type { FooterProps } from './interface'

// The components only declare the names of their props
export const SummaryCell = Cell as unknown as DefineComponent<SummaryCellProps>
export const SummaryRow = Row as unknown as DefineComponent<FooterRowProps>

export const FooterComponents: any = Object.assign(Summary, {
  Row: SummaryRow,
  Cell: SummaryCell,
})

export default Footer
