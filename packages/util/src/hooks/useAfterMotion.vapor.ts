import type { Ref } from 'vue'
import { shallowRef, watch } from 'vue'

/**
 * Follows the value at the end of the flush. Vapor updates `v-show` and `v-if` in a
 * `Transition` before the `Transition` itself, so what is opened along with another motion
 * would still run the previous one. In the Virtual DOM `v-show` changes as late.
 */
export default function useAfterMotion<T>(getValue: () => T): Readonly<Ref<T>> {
  const value = shallowRef(getValue())
  watch(getValue, (next) => {
    value.value = next
  }, { flush: 'post' })
  return value
}
