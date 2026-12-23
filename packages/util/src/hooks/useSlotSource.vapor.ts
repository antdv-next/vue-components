import type { ShallowRef } from 'vue'
import { shallowRef } from 'vue'

/** Slots are reactive in Vapor, so there is nothing to follow. */
export default function useSlotSource(): Readonly<ShallowRef<unknown>> {
  return shallowRef()
}
