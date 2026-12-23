import type { ShallowRef } from 'vue'
import { shallowRef } from 'vue'

/** Contents follow what they read in Vapor, so there is nothing to tell them. */
export default function useContentVersion() {
  return (): unknown => undefined
}

export function useBodyVersion(): Readonly<ShallowRef<unknown>> {
  return shallowRef()
}
