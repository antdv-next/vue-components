import type { ComputedRef, CSSProperties, Ref, Slots } from 'vue'
import type { ListRow } from '../interface'
import useSlotSource from '@v-c/util/dist/hooks/useSlotSource'
import { computed } from 'vue'

/**
 * Calls the default slot for a row. It is another function whenever all the rows have to
 * render again: for another slot, and for other data, as the items may have been changed
 * in place. There is none in Vapor, where a slot updates by itself, see `useRenderRow.vapor.ts`.
 */
export default function useRenderRow(
  list: Ref<any[]>,
  slots: Slots,
  style: Ref<CSSProperties>,
  offsetX: Ref<number>,
): ComputedRef<(row: ListRow) => any> | undefined {
  const slotSource = useSlotSource(slots)

  return computed(() => {
    void slotSource.value
    void list.value
    return ({ item, index }) => slots.default?.({
      item,
      index,
      // Getters, or a horizontal scroll would render the rows that do not use them
      get style() {
        return style.value
      },
      get offsetX() {
        return offsetX.value
      },
    })
  })
}
