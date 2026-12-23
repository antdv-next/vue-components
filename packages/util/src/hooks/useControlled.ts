import type { ComputedRef } from 'vue'
import { computed, shallowRef } from 'vue'

/**
 * State that a prop controls while it is not `undefined`. Releasing the prop
 * resets the state to `undefined`.
 *
 * One ref and one computed. `useMergedState` has two refs and two watchers, which
 * add up when a page has many instances; use it only for `postState`.
 */
export default function useControlled<T>(getProp: () => T | undefined, defaultValue?: T): [ComputedRef<T | undefined>, (value: T | undefined) => void] {
  // Replaced by a change, but cleared in place, which triggers nothing
  const inner = shallowRef<{ value?: T }>({ value: defaultValue })
  const merged = computed(() => {
    const state = inner.value
    const prop = getProp()
    if (prop === undefined)
      return state.value
    state.value = undefined
    return prop
  })
  return [merged, value => inner.value = { value }]
}
