import type { ComputedRef, Ref } from 'vue'
import type { ListRow } from '../interface'
import { computed } from 'vue'

/**
 * The rows to render. One that stays in view with the same item and index stays the same
 * object, so that a scroll only renders the new ones.
 */
export default function useChildren<T>(
  list: Ref<T[]>,
  startIndex: Ref<number>,
  endIndex: Ref<number>,
): ComputedRef<ListRow<T>[]> {
  return computed((prev?: ListRow<T>[]) => {
    const start = startIndex.value
    const prevStart = prev?.[0]?.index ?? 0
    return list.value.slice(start, endIndex.value + 1).map((item, i) => {
      const index = start + i
      const row = prev?.[index - prevStart]
      return row && row.item === item ? row : { item, index }
    })
  })
}
