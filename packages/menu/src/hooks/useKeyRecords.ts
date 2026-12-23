import { onBeforeUnmount, ref, shallowRef, triggerRef } from 'vue'
import { nextSlice } from '../utils/timeUtil'

const PATH_SPLIT = '__VC_UTIL_PATH_SPLIT__'

const getPathStr = (keyPath: string[]) => keyPath.join(PATH_SPLIT)
const getPathKeys = (keyPathStr: string) => keyPathStr.split(PATH_SPLIT)

export const OVERFLOW_KEY = 'vc-menu-more'

export type KeyRecords = ReturnType<typeof useKeyRecords>

export default function useKeyRecords() {
  // The maps are mutated in place and readers are notified via `triggerRef`.
  // Register / unregister work on the raw maps and plain counters so they never
  // read reactive state: items unregister from watcher cleanups, which run inside
  // the parent's render effect on unmount and would otherwise subscribe (and,
  // through the counter write, re-trigger) that parent.
  const key2path = new Map<string, string>()
  const path2key = new Map<string, string>()
  const key2pathRef = shallowRef(key2path)
  const path2keyRef = shallowRef(path2key)
  const overflowKeys = ref<string[]>([])
  let updateId = 0
  let destroyed = false

  const schedulePathRegisterUpdate = () => {
    updateId += 1
    const id = updateId

    nextSlice(() => {
      if (!destroyed && id === updateId) {
        triggerRef(key2pathRef)
        triggerRef(path2keyRef)
      }
    })
  }

  /** How often a path is registered: when an item moves, its new place can register first */
  const pathCounts = new Map<string, number>()
  const updateCount = (path: string, change: number) => {
    const count = (pathCounts.get(path) || 0) + change
    if (count > 0)
      pathCounts.set(path, count)
    else
      pathCounts.delete(path)
    return count
  }

  const registerPath = (key: string, keyPath: string[]) => {
    const connectedPath = getPathStr(keyPath)
    const count = updateCount(connectedPath, 1)
    const formerPath = key2path.get(key)

    // Warning for invalidate or duplicated `key`
    if (process.env.NODE_ENV !== 'production' && formerPath !== undefined) {
      nextSlice(() => {
        // Unless it was only moved
        if (!destroyed && (formerPath === connectedPath ? pathCounts.get(connectedPath)! >= count : pathCounts.has(formerPath) && pathCounts.has(connectedPath))) {
          console.warn(
            `Duplicated key '${key}' used in Menu by path [${keyPath.join(' > ')}]`,
          )
        }
      })
    }

    // Fill map
    path2key.set(connectedPath, key)
    key2path.set(key, connectedPath)
    schedulePathRegisterUpdate()
  }

  const unregisterPath = (key: string, keyPath: string[]) => {
    const connectedPath = getPathStr(keyPath)
    if (updateCount(connectedPath, -1) <= 0) {
      path2key.delete(connectedPath)
      if (key2path.get(key) === connectedPath)
        key2path.delete(key)
    }
    schedulePathRegisterUpdate()
  }

  const refreshOverflowKeys = (keys: string[]) => {
    overflowKeys.value = keys
  }

  const getKeyPath = (eventKey: string, includeOverflow?: boolean) => {
    const fullPath = key2pathRef.value.get(eventKey) || ''
    const keys = getPathKeys(fullPath)

    if (includeOverflow && overflowKeys.value.includes(keys[0])) {
      keys.unshift(OVERFLOW_KEY)
    }

    return keys
  }

  const isSubPathKey = (pathKeys: string[], eventKey: string) =>
    pathKeys
      .filter(item => item !== undefined)
      .some((pathKey) => {
        const pathKeyList = getKeyPath(pathKey, true)
        return pathKeyList.includes(eventKey)
      })

  const getKeys = () => {
    const keys = [...key2pathRef.value.keys()]

    if (overflowKeys.value.length) {
      keys.push(OVERFLOW_KEY)
    }

    return keys
  }

  /**
   * Find current key related child path keys
   */
  const getSubPathKeys = (key: string): Set<string> => {
    const connectedPath = `${key2pathRef.value.get(key)}${PATH_SPLIT}`
    const pathKeys = new Set<string>();

    [...path2keyRef.value.keys()].forEach((pathKey) => {
      if (pathKey.startsWith(connectedPath)) {
        pathKeys.add(path2keyRef.value.get(pathKey)!)
      }
    })
    return pathKeys
  }

  onBeforeUnmount(() => {
    destroyed = true
  })

  return {
    // Register
    registerPath,
    unregisterPath,
    refreshOverflowKeys,

    // Util
    isSubPathKey,
    getKeyPath,
    getKeys,
    getSubPathKeys,
  }
}
