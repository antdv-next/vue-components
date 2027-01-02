import type { Ref } from 'vue'
import type { Color } from '../color'
import type { TransformOffset } from '../interface'
import { onScopeDispose, ref, watch } from 'vue'

type EventType
  = | MouseEvent
    | TouchEvent

type EventHandle = (e: EventType) => void

interface useColorDragProps {
  /** Getter so the offset follows controlled value changes */
  color: () => Color
  containerRef: Ref<HTMLDivElement>
  targetRef: Ref<{ transformDomRef: HTMLDivElement }>
  direction?: 'x' | 'y'
  onDragChange?: (offset: TransformOffset) => void
  onDragChangeComplete?: () => void
  /** Called when an active drag ends without completing (touch cancel or disabled) */
  onDragCancel?: () => void
  calculate?: () => TransformOffset
  /** Getter so toggling `disabled` takes effect without remounting */
  disabledDrag?: () => boolean
}

type Point = Pick<MouseEvent, 'pageX' | 'pageY'>

function getPosition(obj: Point, doc: Document) {
  const scrollXOffset = doc.documentElement.scrollLeft
    || doc.body.scrollLeft
    || doc.defaultView?.pageXOffset
    || 0
  const scrollYOffset = doc.documentElement.scrollTop
    || doc.body.scrollTop
    || doc.defaultView?.pageYOffset
    || 0
  return { pageX: obj.pageX - scrollXOffset, pageY: obj.pageY - scrollYOffset }
}

function useColorDrag(
  props: useColorDragProps,
): [Ref<TransformOffset>, EventHandle] {
  const {
    targetRef,
    containerRef,
    direction,
    onDragChange,
    onDragChangeComplete,
    onDragCancel,
    calculate,
    disabledDrag,
  } = props

  const offsetValue = ref({ x: 0, y: 0 })
  // Plain variable (React's `useRef`): `removeEventListener` runs from a
  // scope disposal, which on unmount executes inside the parent's render
  // effect, where reading and writing a ref would re-trigger that parent.
  let cleanup: (() => void) | null = null
  // Identifier of the touch that owns the active drag
  let touchId: number | undefined

  const removeEventListener = () => {
    cleanup?.()
    cleanup = null
  }
  // Always get position from `color`, including controlled and keyboard changes.
  watch(props.color, () => {
    offsetValue.value = calculate!()
  }, {
    immediate: true,
  })
  // Only unmount detaches an in-progress drag; color updates during a drag must not.
  onScopeDispose(removeEventListener)

  // Disabling the picker stops an in-progress drag without completing it.
  watch(() => !!disabledDrag?.(), (disabled) => {
    if (disabled) {
      removeEventListener()
      onDragCancel?.()
    }
  })

  const updateOffset = (point: Point) => {
    if (!containerRef.value || !targetRef.value) {
      return false
    }
    const { pageX, pageY } = getPosition(point, containerRef.value.ownerDocument)
    const {
      x: rectX,
      y: rectY,
      width,
      height,
    } = containerRef.value.getBoundingClientRect()
    // A collapsed panel cannot map pointer coordinates to color channels.
    if (!width || (direction !== 'x' && !height)) {
      return false
    }

    const { width: targetWidth, height: targetHeight }
      = targetRef.value.transformDomRef.getBoundingClientRect()

    // const centerOffsetX = targetWidth / 2
    // const centerOffsetY = targetHeight / 2

    const percentX = ((pageX - rectX) / width) * 100
    const percentY = ((pageY - rectY) / height) * 100

    // const offsetX = Math.max(0, Math.min(pageX - rectX, width)) - centerOffsetX
    // const offsetY = Math.max(0, Math.min(pageY - rectY, height)) - centerOffsetY

    const offsetX = Math.max(0, Math.min(percentX, 100))
    const offsetY = Math.max(0, Math.min(percentY, 100))

    const calcOffset = {
      x: offsetX,
      y: direction === 'x' ? offsetValue.value.y : offsetY,
    }

    // Exclusion of boundary cases
    if (
      (targetWidth === 0 && targetHeight === 0)
      || targetWidth !== targetHeight
    ) {
      return false
    }

    offsetValue.value = calcOffset
    onDragChange?.(calcOffset)
  }

  const getDragPoint = (e: EventType): Point | undefined => {
    if (!('touches' in e)) {
      return e
    }
    const list = e.changedTouches?.length ? e.changedTouches : e.touches
    return Array.from(list).find(touch => touch.identifier === touchId)
  }

  const onDragMove: EventHandle = (e) => {
    const point = getDragPoint(e)
    if (point) {
      e.preventDefault()
      updateOffset(point)
    }
  }

  const onDragStop: EventHandle = (e) => {
    // Another finger was lifted, the one that owns the drag is still down
    if ('touches' in e && e.changedTouches?.length && !getDragPoint(e)) {
      return
    }
    const canceled = e.type === 'touchcancel'
    if (!canceled) {
      e.preventDefault()
    }
    removeEventListener()
    if (!canceled) {
      onDragChangeComplete?.()
    }
    else {
      onDragCancel?.()
    }
  }

  const onDragStart: EventHandle = (e) => {
    // https://github.com/ant-design/ant-design/issues/43529
    // document.removeEventListener('mousemove', mouseMoveHandler)
    // document.removeEventListener('mouseup', mouseUpHandler)

    removeEventListener()

    if (disabledDrag?.()) {
      return
    }
    // The new drag replaces any previous one, even if its finger is still down
    const start = 'touches' in e ? (e.changedTouches?.[0] ?? e.touches[0]) : e
    if (!start) {
      return
    }
    touchId = 'identifier' in start ? start.identifier : undefined
    // The picker may be rendered into another document, e.g. an iframe
    const doc = containerRef.value?.ownerDocument ?? document
    // Only listen for the input that started the drag
    if ('touches' in e) {
      // Browsers treat document-level touch listeners as passive by default,
      // which makes preventDefault() a no-op and lets the page scroll during a
      // drag. The listener only exists while a drag is in progress, so opting
      // out of passive costs nothing for normal scrolling.
      doc.addEventListener('touchmove', onDragMove, { passive: false })
      doc.addEventListener('touchend', onDragStop)
      doc.addEventListener('touchcancel', onDragStop)
    }
    else {
      doc.addEventListener('mousemove', onDragMove)
      doc.addEventListener('mouseup', onDragStop)
    }
    // Keep the document which started this drag, even after unmount
    cleanup = () => {
      doc.removeEventListener('mousemove', onDragMove)
      doc.removeEventListener('mouseup', onDragStop)
      doc.removeEventListener('touchmove', onDragMove)
      doc.removeEventListener('touchend', onDragStop)
      doc.removeEventListener('touchcancel', onDragStop)
    }
    try {
      updateOffset(start)
    }
    catch (error) {
      removeEventListener()
      onDragCancel?.()
      throw error
    }
  }

  return [offsetValue, onDragStart]
}

export default useColorDrag
