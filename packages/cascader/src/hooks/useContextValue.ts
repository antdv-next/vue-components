import type { Ref } from 'vue'
import { computed } from 'vue'

/**
 * Makes the value of the context from an object with getters. It is a new one whenever any
 * of them changes, so that all columns render again and show plain options that were changed
 * in place. Vapor uses `useContextValue.vapor.ts` in its place.
 */
export default function useContextValue<T extends object>(getters: T): Ref<T> {
  return computed(() => ({ ...getters }))
}
