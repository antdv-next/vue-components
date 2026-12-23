import type { Key } from '@v-c/util/dist/type'
import type { Ref } from 'vue'
import type { GetKey } from '../interface'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import { markRaw, onUnmounted, ref } from 'vue'
import CacheMap from '../utils/CacheMap'

function parseNumber(value: string) {
  const num = parseFloat(value)
  return isNaN(num) ? 0 : num
}

export default function useHeights<T>(
  getKey: GetKey<T>,
  onItemAdd?: (item: T) => void,
  onItemRemove?: (item: T) => void,
): [
  setInstanceRef: (item: T, instance: HTMLElement | null) => void,
  collectHeight: (sync?: boolean) => void,
  cacheMap: CacheMap,
  updatedMark: Ref<number>,
] {
  const updatedMark = ref(0)
  // Neither may be reactive: refs are set while the row renders, which would then depend on them
  const instanceMap = new Map<Key, HTMLElement>()
  const heightsRef = markRaw(new CacheMap())

  let promiseId = 0

  function cancelRaf() {
    promiseId += 1
  }

  function collectHeight(sync = false) {
    cancelRaf()

    const doCollect = () => {
      let changed = false

      instanceMap.forEach((element, key) => {
        element = getDOM(element) as any
        if (element && element.offsetParent) {
          const { offsetHeight } = element
          const { marginTop, marginBottom } = getComputedStyle(element)

          const marginTopNum = parseNumber(marginTop)
          const marginBottomNum = parseNumber(marginBottom)
          const totalHeight = offsetHeight + marginTopNum + marginBottomNum

          if (heightsRef.get(key) !== totalHeight) {
            heightsRef.set(key, totalHeight)
            changed = true
          }
        }
      })

      // Always trigger update mark to tell parent that should re-calculate heights when resized
      if (changed) {
        updatedMark.value += 1
      }
    }

    if (sync) {
      doCollect()
    }
    else {
      promiseId += 1
      const id = promiseId
      Promise.resolve().then(() => {
        if (id === promiseId) {
          doCollect()
        }
      })
    }
  }

  function setInstanceRef(item: T, instance: HTMLElement | null) {
    const key = getKey(item)
    const origin = instanceMap.get(key)

    // Only update if the instance actually changed
    if (origin === instance) {
      return
    }

    if (instance) {
      instanceMap.set(key, instance)
      collectHeight()
    }
    else {
      instanceMap.delete(key)
    }

    // Instance changed
    if (!origin !== !instance) {
      if (instance) {
        onItemAdd?.(item)
      }
      else {
        onItemRemove?.(item)
      }
    }
  }

  onUnmounted(() => {
    cancelRaf()
  })

  return [setInstanceRef, collectHeight, heightsRef, updatedMark]
}
