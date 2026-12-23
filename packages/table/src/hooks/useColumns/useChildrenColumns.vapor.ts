import type { ShallowRef, Slots } from 'vue'
import type { ColumnsType, TableProps } from '../../interface'
import { useSlotData } from '@v-c/util/dist/hooks/useSlotData'
import { shallowRef } from 'vue'

/** A slot renders DOM nodes in Vapor, which carry no data. */
export function convertChildrenToColumns<RecordType>(): ColumnsType<RecordType> {
  return []
}

/** `useChildrenColumns` for Vapor, where the columns can only be passed as `columns`. */
export default function useChildrenColumns<RecordType>(
  props: TableProps<RecordType>,
  slots: Slots,
): { childrenColumns: ShallowRef<ColumnsType<RecordType>>, update: () => void } {
  if (!props.columns) {
    // Warns about children in development
    useSlotData(slots, () => []).activate()
  }
  return { childrenColumns: shallowRef([]), update: () => {} }
}
