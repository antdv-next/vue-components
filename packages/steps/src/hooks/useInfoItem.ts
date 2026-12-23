import type { StepItem } from '../interface'
import { computed } from 'vue'

/** The `item` that render functions get. Vapor uses `useInfoItem.vapor.ts` in its place. */
export default function useInfoItem(getData: () => StepItem): () => StepItem {
  const item = computed(() => {
    const data = getData()
    return { ...data, content: data.content ?? data.description }
  })
  return () => item.value
}
