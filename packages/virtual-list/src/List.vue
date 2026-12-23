<script setup lang="ts">
import type { Key } from '@v-c/util/dist/type'
import type { CSSProperties, Ref } from 'vue'
import type { ExtraRenderInfo, ListProps, ScrollBarRef, ScrollPos } from './interface'
import ResizeObserver from '@v-c/resize-observer'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotRoot from '@v-c/util/dist/SlotRoot'
import { computed, ref, shallowRef, toRaw, toRef, unref, useAttrs, watch } from 'vue'
import Filler from './Filler.vue'
import useChildren from './hooks/useChildren'
import useDragEdgeScroll from './hooks/useDragEdgeScroll'
import useFrameWheel from './hooks/useFrameWheel'
import { useGetSize } from './hooks/useGetSize'
import useHeights from './hooks/useHeights'
import useMobileTouchMove from './hooks/useMobileTouchMove'
import useRenderRow from './hooks/useRenderRow'
import useScrollDrag from './hooks/useScrollDrag'
import useScrollTo from './hooks/useScrollTo'
import Item from './Item.vue'
import ScrollBar from './ScrollBar.vue'
import { getSpinSize } from './utils/scrollbarUtil'

defineOptions({ name: 'VirtualList', inheritAttrs: false })

const props = withDefaults(defineProps<ListProps>(), {
  prefixCls: 'vc-virtual-list',
  fullHeight: true,
  component: 'div',
  virtual: true,
  showScrollBar: 'optional',
})

const slots = defineSlots<{
  default?: (props: { item: any, index: number, style: CSSProperties, offsetX: number }) => any
}>()

const EMPTY_DATA: any[] = []

const ScrollStyle: CSSProperties = {
  overflowY: 'auto',
  overflowAnchor: 'none',
}

const attrs = useAttrs() as { class?: any, style?: any, [key: string]: any }

const itemHeight = computed(() => props.itemHeight)

// Keep `itemKey` in a plain variable to avoid triggering Vue reactivity tracking
// for every `getKey` call (which can be extremely hot for large lists).
let itemKeyProp = props.itemKey
watch(
  () => props.itemKey,
  (val) => {
    itemKeyProp = val
  },
)

// =============================== Item Key ===============================
function getKey(item: any): Key {
  const _itemKey = itemKeyProp
  if (typeof _itemKey === 'function') {
    return _itemKey(item)
  }
  return item?.[_itemKey as string]
}

// ================================ Height ================================
const [setInstanceRef, collectHeight, heights, heightUpdatedMark] = useHeights(
  getKey,
  undefined,
  undefined,
)

// ================================= MISC =================================
const mergedData = shallowRef(props.data || EMPTY_DATA)
watch(() => props.data, () => {
  mergedData.value = props.data || EMPTY_DATA
})

const useVirtual = computed(
  () => !!(props.virtual !== false && props.height && props.itemHeight),
)

const inVirtual = computed(() => {
  const data = mergedData.value
  return (
    useVirtual.value
    && data
    && (props.itemHeight! * data.length > props.height!
      || !!props.scrollWidth)
  )
})

const componentRef = ref<HTMLDivElement>()
const fillerRef = shallowRef<{ innerElement?: HTMLDivElement }>()
const containerRef = ref<HTMLDivElement>()
const verticalScrollBarRef = shallowRef<ScrollBarRef>()
const horizontalScrollBarRef = shallowRef<ScrollBarRef>()

const offsetTop = ref(0)
const offsetLeft = ref(0)
const scrollMoving = ref(false)

// ScrollBar related
const verticalScrollBarSpinSize = ref(0)
const horizontalScrollBarSpinSize = ref(0)
const contentScrollWidth = ref<number>(props.scrollWidth || 0)

// ========================== Visible Calculation =========================
const scrollHeight = ref(0)
const start = ref(0)
const end = ref(0)
const fillerOffset = ref<number | undefined>(undefined)

// ================================ Scroll ================================
function syncScrollTop(newTop: number | ((prev: number) => number)) {
  let value: number
  if (typeof newTop === 'function') {
    value = newTop(offsetTop.value)
  }
  else {
    value = newTop
  }

  const maxScrollHeight = scrollHeight!.value! - props.height!
  const alignedTop = Math.max(0, Math.min(value, maxScrollHeight || 0))

  if (componentRef.value) {
    componentRef.value.scrollTop = alignedTop
  }
  offsetTop.value = alignedTop
}

// ================================ Range ================================
watch(
  [
    inVirtual,
    useVirtual,
    offsetTop,
    mergedData,
    heightUpdatedMark,
    () => props.height,
  ],
  () => {
    if (!useVirtual.value) {
      scrollHeight.value = 0
      start.value = 0
      end.value = mergedData.value.length - 1
      fillerOffset.value = undefined
      return
    }

    if (!inVirtual.value) {
      // `scrollHeight` follows once the rows are there
      start.value = 0
      end.value = mergedData.value.length - 1
      fillerOffset.value = undefined
      return
    }
    const { itemHeight, height } = props
    const dataLen = mergedData.value.length

    // Fast path when no item has measured height yet (common on first render).
    // Avoid looping through the entire data list, which can be extremely slow for large datasets.
    if (!dataLen) {
      scrollHeight.value = 0
      start.value = 0
      end.value = -1
      fillerOffset.value = 0
      return
    }

    if (unref(heights.id) === 0) {
      const safeItemHeight = itemHeight!
      const safeListHeight = height!

      const startIndex = Math.max(0, Math.floor(offsetTop.value / safeItemHeight))
      const startOffset = startIndex * safeItemHeight

      let endIndex = startIndex + Math.ceil(safeListHeight / safeItemHeight)
      endIndex = Math.min(endIndex + 1, dataLen - 1)

      scrollHeight.value = dataLen * safeItemHeight
      start.value = startIndex
      end.value = endIndex
      fillerOffset.value = startOffset
      return
    }

    let itemTop = 0
    let startIndex: number | undefined
    let startOffset: number | undefined
    let endIndex: number | undefined

    const data = toRaw(mergedData.value)
    const _offsetTop = offsetTop.value
    for (let i = 0; i < dataLen; i += 1) {
      const item = data[i]
      const key = getKey(item)

      const cacheHeight = heights.get(key)
      const currentItemBottom = itemTop + (cacheHeight === undefined ? itemHeight! : cacheHeight)

      if (currentItemBottom >= _offsetTop && startIndex === undefined) {
        startIndex = i
        startOffset = itemTop
      }

      if (currentItemBottom > _offsetTop + height! && endIndex === undefined) {
        endIndex = i
      }

      itemTop = currentItemBottom
    }

    if (startIndex === undefined) {
      startIndex = 0
      startOffset = 0
      endIndex = Math.ceil(height! / itemHeight!)
    }
    if (endIndex === undefined) {
      endIndex = data.length - 1
    }

    endIndex = Math.min(endIndex + 1, data.length - 1)

    scrollHeight.value = itemTop
    start.value = startIndex
    end.value = endIndex
    fillerOffset.value = startOffset
  },
  { immediate: true },
)

// All the rows are rendered, so the height is the one of the content. Before the update it
// would be the one of the former rows.
watch(
  [inVirtual, useVirtual, mergedData, heightUpdatedMark, fillerRef],
  () => {
    if (useVirtual.value && !inVirtual.value)
      scrollHeight.value = fillerRef.value?.innerElement?.offsetHeight || 0
  },
  { flush: 'post' },
)

// Sync scroll top when height changes
watch(
  scrollHeight,
  () => {
    const changedRecord = heights.getRecord()
    // Keeps the rows below in place, for which the ones above have to be out of view
    if (inVirtual.value && changedRecord.size === 1) {
      const recordKey = Array.from(changedRecord.keys())[0]
      const prevCacheHeight = changedRecord.get(recordKey)

      const startItem = mergedData.value[start.value]
      if (startItem && prevCacheHeight === undefined) {
        const startIndexKey = getKey(startItem)
        if (startIndexKey === recordKey) {
          const realStartHeight = heights.get(recordKey)
          const diffHeight = realStartHeight - props.itemHeight!
          syncScrollTop(ori => ori + diffHeight)
        }
      }
    }

    // When list height shrinks (e.g. collapse motion), browser may clamp `scrollTop`
    // but our `offsetTop` ref won't update automatically. Clamp it here to avoid
    // leaving blank space at the bottom in virtual mode.
    if (useVirtual.value && props.height) {
      const maxScrollTop = Math.max(0, scrollHeight.value - props.height)
      if (offsetTop.value > maxScrollTop) {
        syncScrollTop(maxScrollTop)
      }
    }

    heights.resetRecord()
  },
)

// ================================= Size =================================
const size = ref({ width: 0, height: props.height || 0 })

function onHolderResize(sizeInfo: { offsetWidth: number, offsetHeight: number }) {
  size.value = {
    width: sizeInfo.offsetWidth,
    height: sizeInfo.offsetHeight,
  }
  contentScrollWidth.value = props.scrollWidth ?? sizeInfo.offsetWidth
}

// =============================== Scroll ===============================
const isRTL = computed(() => props.direction === 'rtl')

function getVirtualScrollInfo() {
  return {
    x: isRTL.value ? -offsetLeft.value : offsetLeft.value,
    y: offsetTop.value,
  }
}

const lastVirtualScrollInfo = ref(getVirtualScrollInfo())

function triggerScroll(params?: { x?: number, y?: number }) {
  if (props.onVirtualScroll) {
    const nextInfo = { ...getVirtualScrollInfo(), ...params }

    if (
      lastVirtualScrollInfo.value.x !== nextInfo.x
      || lastVirtualScrollInfo.value.y !== nextInfo.y
    ) {
      props.onVirtualScroll(nextInfo)
      lastVirtualScrollInfo.value = nextInfo
    }
  }
}

// ========================== Scroll Position ===========================
const horizontalRange = computed(() =>
  Math.max(0, (contentScrollWidth.value || 0) - size.value.width),
)
const hasHorizontalScroll = computed(() => horizontalRange.value > 0)

const isScrollAtTop = computed(() => offsetTop.value === 0)
const isScrollAtBottom = computed(() => offsetTop.value + props.height! >= scrollHeight.value)
const isScrollAtLeft = computed(() => offsetLeft.value === 0)
const isScrollAtRight = computed(() => offsetLeft.value >= horizontalRange.value)

function keepInHorizontalRange(nextOffsetLeft: number) {
  const max = horizontalRange.value
  return Math.max(0, Math.min(nextOffsetLeft, max))
}

// ========================== Wheel & Touch =========================
function delayHideScrollBar() {
  verticalScrollBarRef.value?.delayHidden()
  horizontalScrollBarRef.value?.delayHidden()
}

const [onWheel, onFireFoxScroll] = useFrameWheel(
  inVirtual,
  isScrollAtTop,
  isScrollAtBottom,
  isScrollAtLeft,
  isScrollAtRight,
  hasHorizontalScroll,
  (offsetY, isHorizontal) => {
    if (isHorizontal) {
      const next = isRTL.value ? offsetLeft.value - offsetY : offsetLeft.value + offsetY
      const aligned = keepInHorizontalRange(next)
      offsetLeft.value = aligned
      triggerScroll({ x: isRTL.value ? -aligned : aligned })
    }
    else {
      syncScrollTop(top => top + offsetY)
    }
  },
)

watch(
  componentRef,
  (element, _prevElement, onCleanup) => {
    if (!element) {
      return
    }

    const onMozMousePixelScroll: EventListener = (rawEvent) => {
      const event = rawEvent as WheelEvent & { detail?: number }
      const detail = event.detail ?? 0
      const scrollingUpAtTop = isScrollAtTop.value && detail < 0
      const scrollingDownAtBottom = isScrollAtBottom.value && detail > 0

      if (inVirtual.value && !scrollingUpAtTop && !scrollingDownAtBottom) {
        event.preventDefault()
      }
    }

    element.addEventListener('wheel', onWheel, { passive: false })
    element.addEventListener('DOMMouseScroll', onFireFoxScroll, { passive: true })
    element.addEventListener('MozMousePixelScroll', onMozMousePixelScroll, { passive: false })

    onCleanup(() => {
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('DOMMouseScroll', onFireFoxScroll)
      element.removeEventListener('MozMousePixelScroll', onMozMousePixelScroll)
    })
  },
  {
    immediate: true,
    flush: 'post',
  },
)

useMobileTouchMove(
  inVirtual,
  componentRef,
  (isHorizontal, offset, _smoothOffset, _e) => {
    if (isHorizontal) {
      const next = isRTL.value ? offsetLeft.value - offset : offsetLeft.value + offset
      const aligned = keepInHorizontalRange(next)
      offsetLeft.value = aligned
      triggerScroll({ x: isRTL.value ? -aligned : aligned })
      return true
    }
    else {
      syncScrollTop(top => top + offset)
      return true
    }
  },
)

useScrollDrag(
  inVirtual,
  componentRef,
  (offset) => {
    syncScrollTop(top => top + offset)
  },
)

// Native HTML5 drag (e.g. a draggable Tree node) toward the edge: the
// `mousemove` path above is not fired during a native drag, and the native
// drag-to-edge autoscroll is disabled by `overflow: hidden`, so drive it from
// the drag events here instead.
useDragEdgeScroll(
  inVirtual,
  componentRef,
  toRef(() => props.height),
  itemHeight,
  (offset) => {
    syncScrollTop(top => top + offset)
  },
)

// ========================== ScrollBar =========================
function onScrollBar(newScrollOffset: number, horizontal?: boolean) {
  const newOffset = newScrollOffset
  if (horizontal) {
    offsetLeft.value = newOffset
    triggerScroll({ x: isRTL.value ? -newOffset : newOffset })
  }
  else {
    syncScrollTop(newOffset)
  }
}

function onScrollbarStartMove() {
  scrollMoving.value = true
}

function onScrollbarStopMove() {
  scrollMoving.value = false
}

// Calculate ScrollBar spin size
watch(
  [() => props.height, scrollHeight, inVirtual, () => size.value.height],
  () => {
    if (inVirtual.value && props.height && scrollHeight.value) {
      verticalScrollBarSpinSize.value = getSpinSize(size.value.height, scrollHeight.value)
    }
  },
  { immediate: true },
)

watch(
  [() => size.value.width, contentScrollWidth],
  () => {
    if (inVirtual.value && contentScrollWidth.value) {
      horizontalScrollBarSpinSize.value = getSpinSize(size.value.width, contentScrollWidth.value)
    }
  },
  { immediate: true },
)

watch(
  () => props.scrollWidth,
  (val) => {
    contentScrollWidth.value = val ?? size.value.width
    offsetLeft.value = keepInHorizontalRange(offsetLeft.value)
  },
  { immediate: true },
)

function onFallbackScroll(e: Event) {
  const target = e.currentTarget as HTMLDivElement
  const newScrollTop = target.scrollTop
  // In non-virtual render (either `useVirtual` disabled, or `inVirtual` not reached),
  // keep native scroll behavior and just sync state.
  if (!useVirtual.value || !inVirtual.value) {
    offsetTop.value = newScrollTop
  }
  else if (newScrollTop !== offsetTop.value) {
    syncScrollTop(newScrollTop)
  }

  props.onScroll?.(e)
  triggerScroll()
}

// ================================= Ref ==================================
const getSize = useGetSize(mergedData, getKey, heights, itemHeight as Ref<number>)

const [scrollTo, getTotalHeight] = useScrollTo(
  componentRef as Ref<HTMLDivElement>,
  mergedData,
  heights,
  itemHeight as Ref<number>,
  getKey,
  getSize,
  () => collectHeight(true),
  (newTop: number) => {
    // Use getTotalHeight to get more accurate max scroll height
    const totalHeight = getTotalHeight()
    const maxScrollHeight = Math.max(scrollHeight.value, totalHeight) - props.height!
    const alignedTop = Math.max(0, Math.min(newTop, maxScrollHeight || 0))

    if (componentRef.value) {
      componentRef.value.scrollTop = alignedTop
    }
    offsetTop.value = alignedTop
  },
  delayHideScrollBar,
)

defineExpose({
  nativeElement: containerRef,
  getScrollInfo: getVirtualScrollInfo,
  scrollTo: (config: any) => {
    function isPosScroll(arg: any): arg is ScrollPos {
      return arg && typeof arg === 'object' && ('left' in arg || 'top' in arg)
    }
    if (isPosScroll(config)) {
      if (config.left !== undefined) {
        offsetLeft.value = keepInHorizontalRange(config.left)
      }
      scrollTo(config.top as any)
    }
    else {
      scrollTo(config)
    }
  },
})

// ================================ Effect ================================
watch(
  [start, end, mergedData],
  () => {
    if (props.onVisibleChange) {
      const renderList = mergedData.value.slice(start.value, end.value + 1)
      props.onVisibleChange(renderList, mergedData.value)
    }
  },
  {
    flush: 'post',
  },
)

// ================================ Render ================================
const rowStyle = computed<CSSProperties>(() => ({ width: `${contentScrollWidth.value}px` }))

const listChildren = useChildren(mergedData, start, end)
const renderRow = useRenderRow(mergedData, slots, rowStyle, offsetLeft)

/** Only for the `SlotRoot` of a row, whose first root has the key 0. It stands for the row, as in `Item`. */
function onRowRoot(item: any, element: HTMLElement | null, key: PropertyKey) {
  if (key === 0)
    setInstanceRef(item, element)
}

/** Getters, or `extraRender` would run on every scroll even if it does not use the offset. */
const extraInfo: ExtraRenderInfo = {
  get start() {
    return start.value
  },
  get end() {
    return end.value
  },
  get virtual() {
    return inVirtual.value
  },
  get offsetX() {
    return offsetLeft.value
  },
  get scrollTop() {
    return offsetTop.value
  },
  get offsetY() {
    return fillerOffset.value || 0
  },
  get rtl() {
    return isRTL.value
  },
  getSize,
}

const renderNode = useRenderNode()

/** `Filler` calls it, so that not the whole list has to follow what it reads. */
function renderExtra() {
  return renderNode(props.extraRender, extraInfo)
}

function getHolderSizeStyle(style: any): Pick<CSSProperties, 'height' | 'maxHeight'> {
  if (!style) {
    return {}
  }
  if (Array.isArray(style)) {
    return style.reduce((acc, item) => Object.assign(acc, getHolderSizeStyle(item)), {})
  }
  if (typeof style === 'object') {
    const { height, maxHeight } = style as any
    const sizeStyle: Pick<CSSProperties, 'height' | 'maxHeight'> = {}
    if (height !== undefined)
      sizeStyle.height = height
    if (maxHeight !== undefined)
      sizeStyle.maxHeight = maxHeight
    return sizeStyle
  }
  return {}
}

const componentStyle = computed(() => {
  const res: CSSProperties = {}

  if (props.height) {
    res[props.fullHeight ? 'height' : 'maxHeight'] = `${props.height}px`
    Object.assign(res, ScrollStyle)

    // Only lock native scrolling when we are really in virtual mode.
    // If `useVirtual` is enabled but `inVirtual` is false (e.g. small list, or inaccurate `itemHeight`),
    // we should keep native scrolling available.
    if (inVirtual.value) {
      res.overflowY = 'hidden'

      if (horizontalRange.value > 0) {
        res.overflowX = 'hidden'
      }

      if (scrollMoving.value) {
        res.pointerEvents = 'none'
      }
    }
  }
  else {
    // When virtual is disabled, some consumers set a fixed height via `style` instead of `height` prop.
    // Apply `height/maxHeight` to the scroll holder as well so native scrolling works as expected.
    const holderSizeStyle = getHolderSizeStyle(attrs.style)
    if (holderSizeStyle.height !== undefined || holderSizeStyle.maxHeight !== undefined) {
      Object.assign(res, holderSizeStyle, ScrollStyle)
    }
  }

  return res
})

const restAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return rest
})
</script>

<template>
  <div
    ref="containerRef"
    v-bind="restAttrs"
    :style="[{ position: 'relative' }, attrs.style]"
    :dir="isRTL ? 'rtl' : undefined"
    :class="[prefixCls, { [`${prefixCls}-rtl`]: isRTL }, attrs.class]"
  >
    <ResizeObserver @resize="onHolderResize">
      <component
        :is="component"
        ref="componentRef"
        :class="`${prefixCls}-holder`"
        :style="componentStyle"
        @scroll="onFallbackScroll"
        @mouseenter="delayHideScrollBar"
      >
        <Filler
          ref="fillerRef"
          :prefix-cls="prefixCls"
          :height="scrollHeight"
          :offset-x="offsetLeft"
          :offset-y="fillerOffset"
          :inner-props="innerProps"
          :rtl="isRTL"
          :render-extra="renderExtra"
          @inner-resize="collectHeight()"
        >
          <template v-if="renderRow">
            <Item
              v-for="row in listChildren"
              :key="getKey(row.item)"
              :row="row"
              :render-row="renderRow"
              :set-ref="setInstanceRef"
            />
          </template>
          <template v-else>
            <SlotRoot
              v-for="row in listChildren"
              :key="getKey(row.item)"
              :on-root="(element: any, key: any) => onRowRoot(row.item, element, key)"
            >
              <slot :item="row.item" :index="row.index" :style="rowStyle" :offset-x="offsetLeft" />
            </SlotRoot>
          </template>
        </Filler>
      </component>
    </ResizeObserver>

    <ScrollBar
      v-if="inVirtual && scrollHeight > (height || 0)"
      ref="verticalScrollBarRef"
      :prefix-cls="prefixCls"
      :scroll-offset="offsetTop"
      :scroll-range="scrollHeight"
      :rtl="isRTL"
      :spin-size="verticalScrollBarSpinSize"
      :container-size="size.height"
      :show-scroll-bar="showScrollBar"
      :style="styles?.verticalScrollBar"
      :thumb-style="styles?.verticalScrollBarThumb"
      @scroll="onScrollBar"
      @start-move="onScrollbarStartMove"
      @stop-move="onScrollbarStopMove"
    />

    <ScrollBar
      v-if="inVirtual && contentScrollWidth > size.width"
      ref="horizontalScrollBarRef"
      :prefix-cls="prefixCls"
      :scroll-offset="offsetLeft"
      :scroll-range="contentScrollWidth"
      :rtl="isRTL"
      :spin-size="horizontalScrollBarSpinSize"
      :container-size="size.width"
      horizontal
      :show-scroll-bar="showScrollBar"
      :style="styles?.horizontalScrollBar"
      :thumb-style="styles?.horizontalScrollBarThumb"
      @scroll="onScrollBar"
      @start-move="onScrollbarStartMove"
      @stop-move="onScrollbarStopMove"
    />
  </div>
</template>
