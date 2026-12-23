import type { Ref } from 'vue'
import { shallowRef } from 'vue'

/** `useContextValue` for Vapor, where everything only updates with what it reads. */
export default function useContextValue<T extends object>(getters: T): Ref<T> {
  return shallowRef(getters)
}
