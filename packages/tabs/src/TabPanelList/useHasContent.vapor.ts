import type { Slots } from 'vue'
import { onScopeDispose, shallowRef } from 'vue'

/** `useHasContent` for Vapor, where a slot without content is one that shows its fallback. */
export default function useHasContent(slots: Slots) {
  const empty = shallowRef(false)
  return {
    hasContent: () => !empty.value,
    onFallback: () => {
      if (slots.default) {
        empty.value = true
        onScopeDispose(() => empty.value = false)
      }
    },
  }
}
