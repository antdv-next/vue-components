import type { ShallowRef } from 'vue'
import { onBeforeUpdate, shallowRef } from 'vue'

/**
 * Changes when the component renders again. Content that it puts into the slot of another
 * component would otherwise only follow what it reads from reactive data.
 *
 * Vapor uses `useContentVersion.vapor.ts` in its place.
 */
export default function useContentVersion(): Readonly<ShallowRef<number>> {
  const version = shallowRef(0)
  onBeforeUpdate(() => {
    version.value += 1
  })
  return version
}
