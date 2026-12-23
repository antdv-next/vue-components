import type { ShallowRef } from 'vue'
import { shallowRef } from 'vue'

/** Contents follow what they read in Vapor, so there is nothing to tell them. */
export default function useContentVersion(): Readonly<ShallowRef<number>> {
  return shallowRef(0)
}
