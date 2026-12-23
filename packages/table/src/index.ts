import type { ColumnsType, ColumnType, DataIndex, ExpandableConfig, ExpandIconComponent, ExpandIconProps, FixedType, GetComponentProps, GetRowKey, Reference, RenderedCell, TableProps } from './interface'
import type { VirtualTableProps } from './VirtualTable/interface'
import { EXPAND_COLUMN, INTERNAL_HOOKS } from './constant'
import { FooterComponents as Summary, SummaryCell, SummaryRow } from './Footer'
import Column from './sugar/Column.vue'
import ColumnGroup from './sugar/ColumnGroup.vue'
import InternalTable from './Table.vue'
import { INTERNAL_COL_DEFINE } from './utils/legacyUtil'
import VirtualTable from './VirtualTable/index.vue'

const Table = Object.assign(InternalTable, {
  EXPAND_COLUMN,
  INTERNAL_HOOKS,
  Column,
  ColumnGroup,
  Summary,
})

export type {
  DataIndex,
  ExpandableConfig,
  ExpandIconComponent,
  ExpandIconProps,
  FixedType,
  GetComponentProps,
  GetRowKey,
  RenderedCell,
}
export {
  Column,
  ColumnGroup,
  type ColumnsType,
  type ColumnType,
  EXPAND_COLUMN,
  INTERNAL_COL_DEFINE,
  INTERNAL_HOOKS,
  type Reference,
  Summary,
  SummaryCell,
  SummaryRow,
  type TableProps,
  VirtualTable,
  type VirtualTableProps,
}

export default Table
