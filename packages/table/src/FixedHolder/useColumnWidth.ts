import type { Ref } from 'vue'
import { computed } from 'vue'

export default function useColumnWidth(colWidths: Ref<readonly number[]>, columnCount: Ref<number>) {
  return computed(() => {
    const cloneColumns: number[] = []
    for (let i = 0; i < columnCount.value; i += 1) {
      const val = colWidths.value[i]
      if (val !== undefined) {
        cloneColumns[i] = val
      }
      else {
        return null
      }
    }
    return cloneColumns
  })
}
