import type { Ref } from 'vue'
import { toRef } from 'vue'

/**
 * What `v-show` and `v-if` in a `Transition` depend on. Vapor uses `useAfterMotion.vapor.ts`
 * in its place, as it updates them before the props of the `Transition`.
 */
export default function useAfterMotion<T>(getValue: () => T): Readonly<Ref<T>> {
  return toRef(getValue)
}
