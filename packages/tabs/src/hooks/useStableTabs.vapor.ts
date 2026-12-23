import type { Tab } from '../interface'
import isEqual from '@v-c/util/dist/isEqual'
import { computed } from 'vue'

/** `useStableTabs` for Vapor, where the content of a row is mounted again for another object. */
export default function useStableTabs(getTabs: () => Tab[]): () => Tab[] {
  const tabs = computed<Tab[]>((prev = []) => {
    const kept = new Map(prev.map(tab => [tab.key, tab]))
    return getTabs().map((tab) => {
      const old = kept.get(tab.key)
      return old && isEqual(old, tab, true) ? old : tab
    })
  })
  return () => tabs.value
}
