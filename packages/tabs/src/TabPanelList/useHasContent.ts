import type { Slots } from 'vue'
import { ensureValidVNode } from '@v-c/util/dist/vnode'
import { setBlockTracking } from 'vue'

/**
 * Whether the slot of a pane renders anything. Content from the `children` prop always counts.
 * Vapor uses `useHasContent.vapor.ts` in its place.
 */
export default function useHasContent(slots: Slots) {
  return {
    // Slots are updated independently of reactive dependencies, so ask the current one
    // while rendering
    hasContent: () => {
      if (!slots.default)
        return true
      // The template that asks collects the vnodes created meanwhile, but these are not rendered
      setBlockTracking(-1)
      try {
        return !!ensureValidVNode(slots.default())?.length
      }
      finally {
        setBlockTracking(1)
      }
    },
    /** While the fallback of the slot renders. */
    onFallback: () => {},
  }
}
