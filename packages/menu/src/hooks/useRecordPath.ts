import type { Ref } from 'vue'
import { watch } from 'vue'
import { useFullPath, useMeasure } from '../context/PathContext'

/** Tells the menu the path of an item that is rendered to measure only. Returns whether it is one. */
export default function useRecordPath(eventKey: Ref<string | undefined>, keyPathRef?: Ref<(string | undefined)[]>): boolean {
  const measure = useMeasure()
  if (!measure) {
    return false
  }

  const connectedKeyPath = keyPathRef ?? useFullPath(eventKey)
  watch(
    [connectedKeyPath],
    (_n, _o, onCleanup) => {
      // Capture plain values: the cleanup must unregister what was registered,
      // and on unmount it runs inside the parent's render effect, where reading
      // a computed would subscribe the parent to this unmounted item.
      const key = eventKey.value!
      const keyPath = connectedKeyPath.value as string[]
      // `measure` is the provider's reactive props, so take the function too.
      const { registerPath, unregisterPath } = measure
      registerPath(key, keyPath)
      onCleanup(() => {
        unregisterPath(key, keyPath)
      })
    },
    {
      immediate: true,
    },
  )
  return true
}
