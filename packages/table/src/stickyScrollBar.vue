<script setup lang="ts">
import type { StickyScrollBarProps } from './interface'
import { clsx } from '@v-c/util'
import { getDOM } from '@v-c/util/dist/Dom/findDOMNode'
import getScrollBarSize from '@v-c/util/dist/getScrollBarSize'
import raf from '@v-c/util/dist/raf'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useInjectTableContext } from './context/TableContext'
import { useLayoutState } from './hooks/useFrame'
import { getOffset } from './utils/offsetUtil'

defineOptions({ name: 'TableStickyScrollBar' })

const props = defineProps<StickyScrollBarProps>()

const MOUSEUP_EVENT = 'mouseup'
const MOUSEMOVE_EVENT = 'mousemove'
const SCROLL_EVENT = 'scroll'
const RESIZE_EVENT = 'resize'

const context = useInjectTableContext()

const [scrollState, setScrollState] = useLayoutState<{ scrollLeft: number, isHiddenScrollBar: boolean }>({
  scrollLeft: 0,
  isHiddenScrollBar: true,
})
const refState = ref<{ delta: number, x: number }>({ delta: 0, x: 0 })
const isActive = ref(false)
const rafRef = ref<number | null>(null)

const bodyScrollWidth = ref(0)
const bodyWidth = ref(0)
function syncBodySize() {
  const bodyNode = props.scrollBodyRef.value
  bodyScrollWidth.value = bodyNode?.scrollWidth || 0
  bodyWidth.value = bodyNode?.clientWidth || 0
}

const scrollBarWidth = computed(() => {
  const totalWidth = bodyScrollWidth.value
  const clientWidth = bodyWidth.value
  return totalWidth ? clientWidth * (clientWidth / totalWidth) : 0
})

function onMouseUp() {
  isActive.value = false
}

function onMouseDown(event: MouseEvent) {
  refState.value.delta = event.pageX - scrollState.value.scrollLeft
  refState.value.x = 0
  isActive.value = true
  event.preventDefault()
}

function onMouseMove(event: MouseEvent) {
  const buttons = (event as any)?.buttons ?? (window as any)?.event?.buttons
  if (!isActive.value || buttons === 0) {
    if (isActive.value) {
      isActive.value = false
    }
    return
  }
  let left = refState.value.x + event.pageX - refState.value.x - refState.value.delta
  const isRTL = props.direction === 'rtl'

  left = Math.max(
    isRTL ? scrollBarWidth.value - bodyWidth.value : 0,
    Math.min(isRTL ? 0 : bodyWidth.value - scrollBarWidth.value, left),
  )

  const shouldScroll = !isRTL || Math.abs(left) + Math.abs(scrollBarWidth.value) < bodyWidth.value
  if (shouldScroll) {
    props.onScroll({
      scrollLeft: (left / bodyWidth.value) * (bodyScrollWidth.value + 2),
    })
    refState.value.x = event.pageX
  }
}

function checkScrollBarVisible() {
  raf.cancel(rafRef.value as any)
  rafRef.value = raf(() => {
    syncBodySize()
    if (!props.scrollBodyRef.value || !props.container) {
      return
    }
    const container = props.container
    const tableOffsetTop = getOffset(props.scrollBodyRef.value).top
    const tableBottomOffset = tableOffsetTop + props.scrollBodyRef.value.offsetHeight
    const currentClientOffset
      = container === window
        ? document.documentElement.scrollTop + window.innerHeight
        : getOffset(container).top + (container as HTMLElement).clientHeight

    if (
      tableBottomOffset - getScrollBarSize() <= currentClientOffset
      || tableOffsetTop >= currentClientOffset - props.offsetScroll
    ) {
      setScrollState(state => ({ ...state, isHiddenScrollBar: true }))
    }
    else {
      setScrollState(state => ({ ...state, isHiddenScrollBar: false }))
    }
  })
}

function setScrollLeft(left: number) {
  setScrollState(state => ({
    ...state,
    scrollLeft: (left / bodyScrollWidth.value) * bodyWidth.value || 0,
  }))
}

defineExpose({
  setScrollLeft,
  checkScrollBarVisible,
})

onMounted(() => {
  document.body.addEventListener(MOUSEUP_EVENT, onMouseUp, false)
  document.body.addEventListener(MOUSEMOVE_EVENT, onMouseMove, false)
  nextTick(checkScrollBarVisible)
})

const removeScrollListeners = ref<(() => void) | null>(null)

onBeforeUnmount(() => {
  document.body.removeEventListener(MOUSEUP_EVENT, onMouseUp)
  document.body.removeEventListener(MOUSEMOVE_EVENT, onMouseMove)
  raf.cancel(rafRef.value as any)
  removeScrollListeners.value?.()
})

watch(
  () => props.scrollBodyRef.value,
  () => {
    nextTick(checkScrollBarVisible)
  },
  {
    immediate: true,
    flush: 'post',
  },
)

watch(
  () => [scrollBarWidth.value, isActive.value],
  () => {
    checkScrollBarVisible()
  },
)

watch(
  () => props.container,
  () => {
    removeScrollListeners.value?.()
    removeScrollListeners.value = null

    if (!props.scrollBodyRef.value || !props.container) {
      return
    }
    const container = props.container
    const scrollParents: Element[] = []
    let parent = getDOM(props.scrollBodyRef.value) as Element | null
    while (parent) {
      scrollParents.push(parent)
      parent = parent.parentElement
    }
    scrollParents.forEach((p) => {
      p.addEventListener(SCROLL_EVENT, checkScrollBarVisible, false)
    })
    window.addEventListener(RESIZE_EVENT, checkScrollBarVisible, false)
    window.addEventListener(SCROLL_EVENT, checkScrollBarVisible, false)
    container.addEventListener(SCROLL_EVENT, checkScrollBarVisible, false)

    removeScrollListeners.value = () => {
      scrollParents.forEach((p) => {
        p.removeEventListener(SCROLL_EVENT, checkScrollBarVisible)
      })
      window.removeEventListener(RESIZE_EVENT, checkScrollBarVisible)
      window.removeEventListener(SCROLL_EVENT, checkScrollBarVisible)
      container.removeEventListener(SCROLL_EVENT, checkScrollBarVisible)
    }
  },
  { immediate: true },
)

watch(
  () => scrollState.value.isHiddenScrollBar,
  (hidden) => {
    if (!hidden) {
      setScrollState((state) => {
        const bodyNode = props.scrollBodyRef.value
        if (!bodyNode) {
          return state
        }
        return {
          ...state,
          scrollLeft: (bodyNode.scrollLeft / bodyNode.scrollWidth) * bodyNode.clientWidth,
        }
      })
    }
  },
)
</script>

<template>
  <div
    v-if="bodyScrollWidth > bodyWidth && scrollBarWidth && !scrollState.isHiddenScrollBar"
    :style="{
      height: `${getScrollBarSize()}px`,
      width: `${bodyWidth}px`,
      bottom: `${offsetScroll}px`,
    }"
    :class="`${context.prefixCls}-sticky-scroll`"
  >
    <div
      :class="clsx(`${context.prefixCls}-sticky-scroll-bar`, {
        [`${context.prefixCls}-sticky-scroll-bar-active`]: isActive,
      })"
      :style="{
        width: `${scrollBarWidth}px`,
        transform: `translate3d(${scrollState.scrollLeft}px, 0, 0)`,
      }"
      @mousedown="onMouseDown"
    />
  </div>
</template>
