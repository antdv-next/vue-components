import type { CSSProperties } from 'vue'
import raf from '@v-c/util/dist/raf'
import { computed, defineComponent, onMounted, onUnmounted, ref, shallowRef, toRaw, watch } from 'vue'

export type ScrollBarDirectionType = 'ltr' | 'rtl'

export interface ScrollBarProps {
  prefixCls: string
  scrollOffset: number
  scrollRange: number
  rtl: boolean
  onScroll: (scrollOffset: number, horizontal?: boolean) => void
  onStartMove: () => void
  onStopMove: () => void
  horizontal?: boolean
  style?: CSSProperties
  thumbStyle?: CSSProperties
  spinSize: number
  containerSize: number
  showScrollBar?: boolean | 'optional'
}

export interface ScrollBarRef {
  delayHidden: () => void
}

function getPageXY(
  e: MouseEvent | TouchEvent,
  horizontal: boolean,
): number {
  const obj = 'touches' in e ? e.touches[0] : e
  return obj[horizontal ? 'pageX' : 'pageY'] - window[horizontal ? 'scrollX' : 'scrollY']
}

function getScrollOffsetByThumbTop(
  thumbTop: number,
  enabledScrollRange: number,
  enabledOffsetRange: number,
): number {
  if (enabledScrollRange <= 0 || enabledOffsetRange <= 0) {
    return 0
  }

  const mergedThumbTop = Math.max(Math.min(thumbTop, enabledOffsetRange), 0)
  const ptg: number = mergedThumbTop / enabledOffsetRange

  let nextScrollOffset = Math.ceil(ptg * enabledScrollRange)
  nextScrollOffset = Math.max(nextScrollOffset, 0)
  nextScrollOffset = Math.min(nextScrollOffset, enabledScrollRange)

  return nextScrollOffset
}

export default defineComponent<ScrollBarProps>({
  name: 'ScrollBar',
  setup(props, { expose }) {
    const dragging = ref(false)
    const pageXY = ref<number | null>(null)
    const startTop = ref<number | null>(null)

    const isLTR = computed(() => !props.rtl)

    // ========================= Refs =========================
    const scrollbarRef = shallowRef<HTMLDivElement>()
    const thumbRef = shallowRef<HTMLDivElement>()

    // ======================= Visible ========================
    const getInitVisible = () => props.showScrollBar === 'optional' ? true : props.showScrollBar
    const visible = ref(getInitVisible())
    let visibleTimeout: ReturnType<typeof setTimeout> | null = null

    watch(() => props.showScrollBar, () => {
      if (visibleTimeout) {
        clearTimeout(visibleTimeout)
        visibleTimeout = null
      }
      visible.value = getInitVisible()
    })

    const delayHidden = () => {
      // Don't auto-hide if showScrollBar is explicitly true or false
      if (props.showScrollBar === true || props.showScrollBar === false)
        return
      if (visibleTimeout)
        clearTimeout(visibleTimeout)
      visible.value = true
      visibleTimeout = setTimeout(() => {
        visible.value = false
      }, 3000)
    }

    // ======================== Range =========================
    const enableScrollRange = computed(() => props.scrollRange - props.containerSize || 0)
    const enableOffsetRange = computed(() => props.containerSize - props.spinSize || 0)

    // ========================= Top ==========================
    const top = computed(() => {
      if (props.scrollOffset === 0 || enableScrollRange.value === 0) {
        return 0
      }
      const ptg = props.scrollOffset / enableScrollRange.value
      return ptg * enableOffsetRange.value
    })

    // ======================== Thumb =========================
    const stateRef = shallowRef({
      top: top.value,
      dragging: dragging.value,
      pageY: pageXY.value,
      startTop: startTop.value,
    })

    watch([top, dragging, pageXY, startTop], () => {
      stateRef.value = {
        top: top.value,
        dragging: dragging.value,
        pageY: pageXY.value,
        startTop: startTop.value,
      }
    })

    const isThumbTarget = (target: EventTarget | null) => {
      return !!target && !!thumbRef.value?.contains(target as Node)
    }

    const scrollToTrackPosition = (e: MouseEvent) => {
      const scrollbarEle = scrollbarRef.value

      if (!scrollbarEle) {
        return
      }

      const rect = scrollbarEle.getBoundingClientRect()
      const pagePosition = getPageXY(e, props.horizontal || false)
      let nextTop: number

      if (!Number.isFinite(pagePosition)) {
        return
      }

      if (props.horizontal) {
        const horizontalStart = isLTR.value ? rect.left : rect.right

        if (!Number.isFinite(horizontalStart)) {
          return
        }

        nextTop
          = (isLTR.value ? pagePosition - horizontalStart : horizontalStart - pagePosition) - props.spinSize / 2
      }
      else {
        if (!Number.isFinite(rect.top)) {
          return
        }

        nextTop = pagePosition - rect.top - props.spinSize / 2
      }

      props.onScroll?.(
        getScrollOffsetByThumbTop(nextTop, enableScrollRange.value, enableOffsetRange.value),
        props.horizontal,
      )
    }

    const onContainerMouseDown = (e: MouseEvent) => {
      e.stopPropagation()
      e.preventDefault()

      if (e.button !== 0 || isThumbTarget(e.target)) {
        return
      }

      scrollToTrackPosition(e)
    }

    const onThumbMouseDown = (e: MouseEvent | TouchEvent) => {
      dragging.value = true
      pageXY.value = getPageXY(e, props.horizontal || false)
      startTop.value = stateRef.value.top

      props?.onStartMove?.()
      e.stopPropagation()
      if (e.cancelable) {
        e.preventDefault()
      }
    }

    // ======================== Effect ========================

    // React make event as passive, but we need to preventDefault
    // Add event on dom directly instead.
    // ref: https://github.com/facebook/react/issues/9809
    onMounted(() => {
      const onScrollbarTouchStart = (e: TouchEvent) => {
        if (e.cancelable) {
          e.preventDefault()
        }
      }

      const scrollbarEle = scrollbarRef.value
      const thumbEle = thumbRef.value

      if (scrollbarEle && thumbEle) {
        scrollbarEle.addEventListener('touchstart', onScrollbarTouchStart, { passive: false })
        thumbEle.addEventListener('touchstart', onThumbMouseDown as any, { passive: false })

        onUnmounted(() => {
          scrollbarEle.removeEventListener('touchstart', onScrollbarTouchStart)
          thumbEle.removeEventListener('touchstart', onThumbMouseDown as any)
        })
      }
    })

    // Effect: Handle dragging
    watch(dragging, (isDragging, _O, onCleanup) => {
      if (isDragging) {
        let moveRafId: number | null = null

        const onMouseMove = (e: MouseEvent | TouchEvent) => {
          const {
            dragging: stateDragging,
            pageY: statePageY,
            startTop: stateStartTop,
          } = stateRef.value
          raf.cancel(moveRafId!)

          const rect = scrollbarRef.value!.getBoundingClientRect()
          const scale = props.containerSize / (props.horizontal ? rect.width : rect.height)

          if (stateDragging) {
            const offset = (getPageXY(e, props.horizontal || false) - (statePageY || 0)) * scale
            let newTop = stateStartTop || 0

            if (!isLTR.value && props.horizontal) {
              newTop -= offset
            }
            else {
              newTop += offset
            }

            const newScrollTop = getScrollOffsetByThumbTop(
              newTop,
              enableScrollRange.value,
              enableOffsetRange.value,
            )

            moveRafId = raf(() => {
              props?.onScroll?.(newScrollTop, props.horizontal)
            })
          }
        }

        const onMouseUp = () => {
          dragging.value = false
          props.onStopMove()
        }

        window.addEventListener('mousemove', onMouseMove, { passive: true } as any)
        window.addEventListener('touchmove', onMouseMove, { passive: true } as any)
        window.addEventListener('mouseup', onMouseUp, { passive: true } as any)
        window.addEventListener('touchend', onMouseUp, { passive: true } as any)

        onCleanup(() => {
          window.removeEventListener('mousemove', onMouseMove)
          window.removeEventListener('touchmove', onMouseMove)
          window.removeEventListener('mouseup', onMouseUp)
          window.removeEventListener('touchend', onMouseUp)

          raf.cancel(moveRafId!)
        })
      }
    })

    // Effect: Delay hidden on scroll offset change
    watch(() => props.scrollOffset, (_n, _o, onCleanup) => {
      delayHidden()
      onCleanup(() => {
        if (visibleTimeout) {
          clearTimeout(visibleTimeout)
        }
      })
    })

    // Imperative handle
    expose({
      delayHidden,
    })

    return () => {
      const { prefixCls, horizontal } = toRaw(props)
      const scrollbarPrefixCls = `${prefixCls}-scrollbar`

      const containerStyle: CSSProperties = {
        position: 'absolute',
        visibility: visible.value ? undefined : 'hidden',
        // Touches on the scrollbar must never pan the page. Unlike `preventDefault` on touchstart,
        // this also holds when the touchstart is not cancelable (e.g. during a momentum scroll).
        touchAction: 'none',
      }

      const thumbStyle: CSSProperties = {
        position: 'absolute',
        borderRadius: '99px',
        background: 'var(--vc-virtual-list-scrollbar-bg, rgba(0, 0, 0, 0.5))',
        cursor: 'pointer',
        userSelect: 'none',
      }

      if (props.horizontal) {
        Object.assign(containerStyle, {
          height: '8px',
          left: 0,
          right: 0,
          bottom: 0,
        })

        Object.assign(thumbStyle, {
          height: '100%',
          width: `${props.spinSize}px`,
          [isLTR.value ? 'left' : 'right']: `${top.value}px`,
        })
      }
      else {
        Object.assign(containerStyle, {
          width: '8px',
          top: 0,
          bottom: 0,
          [isLTR.value ? 'right' : 'left']: 0,
        })

        Object.assign(thumbStyle, {
          width: '100%',
          height: `${props.spinSize}px`,
          top: `${top.value}px`,
        })
      }

      return (
        <div
          ref={scrollbarRef}
          class={[
            scrollbarPrefixCls,
            {
              [`${scrollbarPrefixCls}-horizontal`]: horizontal,
              [`${scrollbarPrefixCls}-vertical`]: !horizontal,
              [`${scrollbarPrefixCls}-visible`]: visible.value,
            },
          ]}
          style={{ ...containerStyle, ...props.style }}
          onMousedown={onContainerMouseDown}
          onMousemove={delayHidden}
        >
          <div
            ref={thumbRef}
            class={[
              `${scrollbarPrefixCls}-thumb`,
              {
                [`${scrollbarPrefixCls}-thumb-moving`]: dragging.value,
              },
            ]}
            style={{ ...thumbStyle, ...props.thumbStyle }}
            onMousedown={onThumbMouseDown}
          />
        </div>
      )
    }
  },
})
