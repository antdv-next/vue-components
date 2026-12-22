import type { Ref } from 'vue'
import type { OnResize, SizeInfo } from './interface'
import { shallowRef, unref, watch } from 'vue'
import { observe, unobserve } from './utils/observerUtil'

/** Reports the size of an element each time it is called and the size is a new one. */
export function createResizeListener(onDelayResize?: OnResize, onSyncResize?: OnResize) {
  let lastSize: SizeInfo = {
    width: -1,
    height: -1,
    offsetWidth: -1,
    offsetHeight: -1,
  }

  return (element: Element) => {
    const target = element as HTMLElement
    const { width, height } = target.getBoundingClientRect()
    const { offsetWidth, offsetHeight } = target

    /**
     * Resize observer trigger when content size changed.
     * In most case we just care about element size,
     * let's use `boundary` instead of `contentRect` here to avoid shaking.
     */
    const fixedWidth = Math.floor(width)
    const fixedHeight = Math.floor(height)

    if (
      lastSize.width !== fixedWidth
      || lastSize.height !== fixedHeight
      || lastSize.offsetWidth !== offsetWidth
      || lastSize.offsetHeight !== offsetHeight
    ) {
      const size = { width: fixedWidth, height: fixedHeight, offsetWidth, offsetHeight }
      lastSize = size

      // IE is strange, right?
      const mergedOffsetWidth = offsetWidth === Math.round(width) ? width : offsetWidth
      const mergedOffsetHeight = offsetHeight === Math.round(height) ? height : offsetHeight

      const sizeInfo = {
        ...size,
        offsetWidth: mergedOffsetWidth,
        offsetHeight: mergedOffsetHeight,
      }

      // Call the callback immediately, let the caller decide whether to defer
      // onResize(sizeInfo, target);
      onSyncResize?.(sizeInfo, target)

      // defer the callback but not defer to next frame
      Promise.resolve().then(() => {
        onDelayResize?.(sizeInfo, target)
      })
    }
  }
}

export default function useResizeObserver(
  enabled: Ref<boolean | undefined>,
  getTarget: Ref<Element | undefined> | (() => HTMLElement),
  onDelayResize?: OnResize,
  onSyncResize?: OnResize,
) {
  const onInternalResize = createResizeListener(onDelayResize, onSyncResize)

  // Dynamic observe.
  // rc-resize-observer#226: when `getTarget` is a function that resolves to an
  // element which isn't ready yet (e.g. a portal target that mounts after the
  // parent renders), bump this counter so the watcher re-runs on the next
  // tick instead of silently never wiring up.
  const funcTargetIdRef = shallowRef(0)
  const isFuncTarget = typeof getTarget === 'function'

  watch(
    [enabled, isFuncTarget ? funcTargetIdRef : (getTarget as Ref<Element | undefined>)],
    (_, _o, onCleanup) => {
      const target = isFuncTarget ? (getTarget as () => HTMLElement)() : unref(getTarget as Ref<Element | undefined>)
      const isEnabled = unref(enabled)
      if (target && isEnabled) {
        observe(target, onInternalResize)
        onCleanup(() => {
          if (target) {
            unobserve(target, onInternalResize)
          }
        })
      }
      else if (isEnabled && isFuncTarget) {
        funcTargetIdRef.value += 1
      }
    },
    {
      immediate: true,
      flush: 'post',
    },
  )
}
