import type { ComputedRef, InjectionKey, Ref } from 'vue'
import type { TableContextProps } from '../context/TableContext'
import type { OnHover } from '../hooks/useHover'
import { computed, inject, provide, shallowRef, watch } from 'vue'

function inHoverRange(cellStartRow: number, cellRowSpan: number, startRow: number, endRow: number) {
  const cellEndRow = cellStartRow + cellRowSpan - 1
  return cellStartRow <= endRow && cellEndRow >= startRow
}

const RowHoverKey: InjectionKey<Ref<boolean>> = Symbol('TableRowHover')

// Cells outside a body row (header, summary) never hover.
const NEVER_HOVERING = shallowRef(false)

/**
 * One "is this row hovered" flag per body row, shared by all of its cells.
 *
 * Cells subscribe to the flag only, so moving the hover re-renders just the rows whose flag
 * flipped. It is a ref written by a watcher rather than a computed: a computed passes every
 * change of its sources on to the cells, which Vue then queues even though the result stays
 * the same. When the rows change their index (sorting, filtering), that put every cell of
 * the table into the queue, and Vue scans the queue once for each component it patches.
 */
export function provideRowHover(rowIndex: Ref<number>, context: TableContextProps) {
  const isHovering = () => inHoverRange(rowIndex.value, 1, context.hoverStartRow, context.hoverEndRow)
  const hovering = shallowRef(isHovering())
  // Runs before the row renders, so the cells never see a stale flag
  watch(isHovering, (value) => {
    hovering.value = value
  })
  provide(RowHoverKey, hovering)
}

export default function useHoverState(
  context: TableContextProps,
): [getHovering: (rowIndex: number, rowSpan: number) => boolean, onHover: OnHover] {
  const rowHovering = inject(RowHoverKey, NEVER_HOVERING)

  // A cell spanning several rows needs its own range; create it on demand and
  // keep it as long as the span does not change.
  let spanHovering: { rowIndex: number, rowSpan: number, ref: ComputedRef<boolean> } | undefined

  const getHovering = (rowIndex: number, rowSpan: number) => {
    if (!rowSpan || rowSpan === 1) {
      return rowHovering.value
    }
    if (!spanHovering || spanHovering.rowIndex !== rowIndex || spanHovering.rowSpan !== rowSpan) {
      spanHovering = {
        rowIndex,
        rowSpan,
        ref: computed(() => inHoverRange(rowIndex, rowSpan, context.hoverStartRow, context.hoverEndRow)),
      }
    }
    return spanHovering.ref.value
  }

  return [getHovering, context.onHover]
}
