import type { Ref } from 'vue'
import { onUnmounted, ref, watch } from 'vue'

const SMOOTH_PTG = 14 / 15

// Handling stays on the touch target (see `onTouchStart`): virtualized items can be unmounted
// mid-gesture, and events on a detached target never bubble up to the list.
function onListTouchMove() {}

export default function useMobileTouchMove(
  inVirtual: Ref<boolean>,
  listRef: Ref<HTMLDivElement | null | undefined>,
  callback: (
    isHorizontal: boolean,
    offset: number,
    smoothOffset: boolean,
    e?: TouchEvent,
  ) => boolean,
) {
  const touchedRef = ref(false)
  const touchXRef = ref(0)
  const touchYRef = ref(0)

  let elementRef: HTMLElement | null = null
  let touchStartElement: HTMLDivElement | null = null

  // Smooth scroll
  let intervalId: ReturnType<typeof setInterval> | null = null

  let cleanUpEvents: () => void

  const stopMomentum = () => {
    if (intervalId) {
      clearInterval(intervalId)
      intervalId = null
    }
  }

  const onTouchMove = (e: TouchEvent) => {
    if (touchedRef.value) {
      const currentX = Math.ceil(e.touches[0].pageX)
      const currentY = Math.ceil(e.touches[0].pageY)
      let offsetX = touchXRef.value - currentX
      let offsetY = touchYRef.value - currentY
      const isHorizontal = Math.abs(offsetX) > Math.abs(offsetY)
      if (isHorizontal) {
        touchXRef.value = currentX
      }
      else {
        touchYRef.value = currentY
      }

      const scrollHandled = callback(isHorizontal, isHorizontal ? offsetX : offsetY, false, e)
      // Once the browser has started a native scroll (e.g. passed through at the list edge),
      // the rest of the sequence is not cancelable and `preventDefault` only logs a warning.
      if (scrollHandled && e.cancelable) {
        e.preventDefault()
      }

      // Smooth interval
      stopMomentum()

      if (scrollHandled) {
        intervalId = setInterval(() => {
          if (isHorizontal) {
            offsetX *= SMOOTH_PTG
          }
          else {
            offsetY *= SMOOTH_PTG
          }
          const offset = Math.trunc(isHorizontal ? offsetX : offsetY)
          if (!callback(isHorizontal, offset, true) || Math.abs(offset) <= 0.1) {
            stopMomentum()
          }
        }, 16)
      }
    }
  }

  const onTouchEnd = (e: TouchEvent) => {
    if (e.type === 'touchcancel') {
      stopMomentum()
    }
    cleanUpEvents()
  }

  const onTouchStart = (e: TouchEvent) => {
    // A stationary touch should interrupt the previous gesture's momentum.
    stopMomentum()
    cleanUpEvents()

    if (e.touches.length === 1 && !touchedRef.value) {
      touchedRef.value = true
      touchXRef.value = Math.ceil(e.touches[0].pageX)
      touchYRef.value = Math.ceil(e.touches[0].pageY)

      elementRef = e.target as HTMLElement
      elementRef.addEventListener('touchmove', onTouchMove, { passive: false })
      elementRef.addEventListener('touchend', onTouchEnd, { passive: true } as any)
      elementRef.addEventListener('touchcancel', onTouchEnd, { passive: true } as any)
    }
  }

  cleanUpEvents = () => {
    touchedRef.value = false

    if (elementRef) {
      elementRef.removeEventListener('touchmove', onTouchMove)
      elementRef.removeEventListener('touchend', onTouchEnd)
      elementRef.removeEventListener('touchcancel', onTouchEnd)
      elementRef = null
    }
  }

  const removeTouchStartListener = () => {
    if (touchStartElement) {
      touchStartElement.removeEventListener('touchstart', onTouchStart)
      touchStartElement.removeEventListener('touchmove', onListTouchMove)
      touchStartElement = null
    }
  }

  const teardown = () => {
    removeTouchStartListener()
    cleanUpEvents()
    stopMomentum()
  }

  onUnmounted(teardown)

  watch(
    [inVirtual, listRef],
    ([enabled, ele], _prev, onCleanup) => {
      if (enabled && ele) {
        touchStartElement = ele
        ele.addEventListener('touchstart', onTouchStart, { passive: true } as any)
        // Browsers decide whether a touch sequence is cancelable by hit-testing for blocking
        // touch listeners at `touchstart`. The real `touchmove` listener is only attached to the
        // target inside `onTouchStart`, which is too late, so every `touchmove` would arrive with
        // `cancelable=false` and the page would scroll along with the list. A persistent
        // non-passive listener on the list marks its area as blocking up front.
        ele.addEventListener('touchmove', onListTouchMove, { passive: false })

        onCleanup(() => {
          teardown()
        })
      }
      else {
        teardown()
      }
    },
    { immediate: true },
  )
}
