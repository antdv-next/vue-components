<script setup lang="ts">
import type { CSSProperties, Ref } from 'vue'
import type { SizeInfo, Tab, TabNavListProps } from '../interface'
import ResizeObserver from '@v-c/resize-observer'
import RenderComponent from '@v-c/util/dist/RenderComponent'
import { computed, Fragment, h, nextTick, onMounted, onUnmounted, ref, shallowRef, toRefs, useSlots, watch } from 'vue'
import useIndicator from '../hooks/useIndicator'
import useOffsets from '../hooks/useOffsets'
import useTouchMove from '../hooks/useTouchMove'
import useVisibleRange from '../hooks/useVisibleRange'
import { useTabContext } from '../TabContext'
import { genDataNodeKey, stringify } from '../utils'
import AddButton from './AddButton.vue'
import ExtraContent from './ExtraContent.vue'
import OperationNode from './OperationNode.vue'
import TabNode from './TabNode.vue'

defineOptions({
  name: 'TabNavList',
  inheritAttrs: false,
})

const props = defineProps<TabNavListProps>()

const {
  className,
  style,
  id,
  animated,
  activeKey,
  rtl,
  extra,
  editable,
  locale,
  tabPosition,
  tabBarGutter: tabBarGutterProp,
  children,
  onTabClick,
  onTabScroll,
  indicator,
  scrollPosition,
  classNames: tabsClassNames,
  styles,
  mobile,
  more,
  getPopupContainer,
  popupClassName,
} = toRefs(props)

const tabBarGutter = computed(() => tabBarGutterProp.value ? `${tabBarGutterProp.value}px` : undefined)

// Support scoped default slot as `children` wrapper function.
// When consumer uses `<template #default="node">...</template>`,
// we invoke the slot for each internal `TabNode`.
const slots = useSlots()
function createSlotWrapper() {
  return (node: any) => {
    // Pass the tab node directly so `#default="node"` works.
    const slotResult = slots.default?.(node)
    if (!slotResult)
      return node

    // Preserve fragment semantics (no extra wrapper element).
    if (Array.isArray(slotResult))
      return slotResult.length ? h(Fragment, null, slotResult) : node

    // Slot can return a single VNode.
    return slotResult
  }
}

// const { tabs, prefixCls } = toRefs(useTabContext()?.value || {})
const ctx = useTabContext()
const tabs = computed(() => ctx?.value.tabs || [])
const prefixCls = computed(() => ctx?.value.prefixCls || '')

const containerRef = ref<HTMLDivElement | null>(null)
const extraLeftRef = ref<HTMLDivElement | null>(null)
const extraRightRef = ref<HTMLDivElement | null>(null)
const tabsWrapperRef = ref<HTMLDivElement | null>(null)
const tabListRef = ref<HTMLDivElement | null>(null)

const tabPositionTopOrBottom = computed(() => tabPosition.value === 'top' || tabPosition.value === 'bottom')

const transformLeft = ref(0)
const transformTop = ref(0)

watch(transformLeft, (next, prev) => {
  if (tabPositionTopOrBottom.value && onTabScroll) {
    props.onTabScroll?.({ direction: next > (prev || 0) ? 'left' : 'right' })
  }
}, { immediate: true })

watch(transformTop, (next, prev) => {
  if (!tabPositionTopOrBottom.value && onTabScroll) {
    props.onTabScroll?.({ direction: next > (prev || 0) ? 'top' : 'bottom' })
  }
}, { immediate: true })

const containerExcludeExtraSize = ref<SizeInfo>([0, 0])
const tabContentSize = ref<SizeInfo>([0, 0])
const firstTabContentSize = computed(() => tabContentSize.value[0])
const addSize = ref<SizeInfo>([0, 0])
const operationSize = ref<SizeInfo>([0, 0])

const tabSizes = shallowRef(new Map())
const tabOffsets = useOffsets(tabs, tabSizes, firstTabContentSize)
const operationsRef = ref<any>(null)
const innerAddButtonRef = ref<HTMLButtonElement | null>(null)

/**
 * Convert `SizeInfo` to unit value. Such as [123, 456] with `top` position get `123`
 */
function getUnitValue(size: SizeInfo, tabPositionTopOrBottom: boolean) {
  return size[tabPositionTopOrBottom ? 0 : 1]
}

// ========================== Unit =========================
const containerExcludeExtraSizeValue = computed(() => getUnitValue(
  containerExcludeExtraSize.value,
  tabPositionTopOrBottom.value,
))

const tabContentSizeValue = computed(() => getUnitValue(tabContentSize.value, tabPositionTopOrBottom.value))
const addSizeValue = computed(() => getUnitValue(addSize.value, tabPositionTopOrBottom.value))
const operationSizeValue = computed(() => getUnitValue(operationSize.value, tabPositionTopOrBottom.value))

const needScroll
  = computed(() => Math.floor(containerExcludeExtraSizeValue.value) < Math.floor(tabContentSizeValue.value + addSizeValue.value))
const visibleTabContentValue = computed(() => needScroll.value
  ? containerExcludeExtraSizeValue.value - operationSizeValue.value
  : containerExcludeExtraSizeValue.value - addSizeValue.value)
// ========================== Util =========================
const operationsHiddenClassName = computed(() => `${prefixCls.value}-nav-operations-hidden`)

const transformComputed = computed(() => {
  let transformMin = 0
  let transformMax = 0

  if (!tabPositionTopOrBottom.value) {
    transformMin = Math.min(0, visibleTabContentValue.value - tabContentSizeValue.value)
    transformMax = 0
  }
  else if (rtl.value) {
    transformMin = 0
    transformMax = Math.max(0, tabContentSizeValue.value - visibleTabContentValue.value)
  }
  else {
    transformMin = Math.min(0, visibleTabContentValue.value - tabContentSizeValue.value)
    transformMax = 0
  }
  return {
    transformMin,
    transformMax,
  }
})

function alignInRange(value: number): number {
  const { transformMin, transformMax } = transformComputed.value
  if (value < transformMin) {
    return transformMin
  }
  if (value > transformMax) {
    return transformMax
  }
  return value
}

// ========================= Mobile ========================
// A plain timer id: `clearTouchMoving` runs from a watcher cleanup, which on
// unmount executes inside the parent's render effect.
let touchMovingTimer: ReturnType<typeof setTimeout> | null = null

const lockAnimation = ref<number>()
function doLockAnimation() {
  lockAnimation.value = Date.now()
}

function clearTouchMoving() {
  if (touchMovingTimer) {
    clearTimeout(touchMovingTimer)
  }
}

useTouchMove(tabsWrapperRef, (offsetX, offsetY) => {
  function doMove(dataRef: Ref<number>, offset: number) {
    dataRef.value = alignInRange(dataRef.value + offset)
  }

  // Skip scroll if place is enough
  if (!needScroll.value) {
    return false
  }

  if (tabPositionTopOrBottom.value) {
    doMove(transformLeft, offsetX)
  }
  else {
    doMove(transformTop, offsetY)
  }

  clearTouchMoving()
  doLockAnimation()

  return true
})

watch(
  () => lockAnimation.value,
  async (_n, _o, onCleanup) => {
    await nextTick()
    if (lockAnimation.value) {
      touchMovingTimer = setTimeout(() => {
        lockAnimation.value = 0
      }, 100)
    }
    onCleanup(() => {
      clearTouchMoving()
    })
  },
  { immediate: true },
)

onUnmounted(() => {
  clearTouchMoving()
})
// ===================== Visible Range =====================
const visibleRangeRef = useVisibleRange(
  tabOffsets,
  // Container
  visibleTabContentValue,
  // Transform
  computed(() => (tabPositionTopOrBottom.value ? transformLeft.value : transformTop.value)),
  // Tabs
  tabContentSizeValue,
  // Add
  addSizeValue,
  // Operation
  operationSizeValue,
  { tabs, tabPosition, rtl },
)
const visibleStart = computed(() => visibleRangeRef.value[0])
const visibleEnd = computed(() => visibleRangeRef.value[1])
const hiddenTabs = computed(() => {
  const startHidden = tabs.value.slice(0, visibleStart.value)
  const endHidden = tabs.value.slice(visibleEnd.value + 1)
  return [...startHidden, ...endHidden]
})
const hasDropdown = computed(() => hiddenTabs.value.length > 0)
const wrapPrefix = computed(() => `${prefixCls.value}-nav-wrap`)
const pingLeft = computed(() => tabPositionTopOrBottom.value ? (rtl.value ? transformLeft.value > 0 : transformLeft.value < 0) : false)
const pingRight = computed(() => {
  if (!tabPositionTopOrBottom.value)
    return false
  if (rtl.value)
    return transformLeft.value !== transformComputed.value.transformMax
  return transformLeft.value !== transformComputed.value.transformMin
})
const pingTop = computed(() => (!tabPositionTopOrBottom.value ? transformTop.value < 0 : false))
const pingBottom = computed(() => (!tabPositionTopOrBottom.value ? transformTop.value !== transformComputed.value.transformMin : false))

// ========================= Scroll ========================
function scrollToTab(key = activeKey.value) {
  const tabOffset = tabOffsets.value.get(key) || {
    width: 0,
    height: 0,
    left: 0,
    right: 0,
    top: 0,
  }

  let ratio: number | null = null
  if (scrollPosition.value === 'start') {
    ratio = 0
  }
  else if (scrollPosition.value === 'center') {
    ratio = 0.5
  }
  else if (scrollPosition.value === 'end') {
    ratio = 1
  }
  else if (typeof scrollPosition.value === 'number' && !Number.isNaN(scrollPosition.value)) {
    ratio = Math.min(1, Math.max(0, scrollPosition.value))
  }

  if (tabPositionTopOrBottom.value) {
    // ============ Align with top & bottom ============
    const newTransform = transformLeft

    if (ratio !== null) {
      newTransform.value = rtl.value
        ? tabOffset.right + tabOffset.width * ratio - visibleTabContentValue.value * ratio
        : -(tabOffset.left + tabOffset.width * ratio - visibleTabContentValue.value * ratio)
    }
    // RTL
    else if (rtl.value) {
      if (tabOffset.right < transformLeft.value) {
        newTransform.value = tabOffset.right
      }
      else if (tabOffset.right + tabOffset.width > transformLeft.value + visibleTabContentValue.value) {
        newTransform.value = tabOffset.right + tabOffset.width - visibleTabContentValue.value
      }
    }
    // LTR
    else if (tabOffset.left < -transformLeft.value) {
      newTransform.value = -tabOffset.left
    }
    else if (tabOffset.left + tabOffset.width > -transformLeft.value + visibleTabContentValue.value) {
      newTransform.value = -(tabOffset.left + tabOffset.width - visibleTabContentValue.value)
    }

    // setTransformTop(0);
    transformTop.value = 0
    transformLeft.value = alignInRange(newTransform.value)
  }
  else {
    // ============ Align with left & right ============
    const newTransform = transformTop

    if (ratio !== null) {
      newTransform.value = -(tabOffset.top + tabOffset.height * ratio - visibleTabContentValue.value * ratio)
    }
    else if (tabOffset.top < -transformTop.value) {
      newTransform.value = -tabOffset.top
    }
    else if (tabOffset.top + tabOffset.height > -transformTop.value + visibleTabContentValue.value) {
      newTransform.value = -(tabOffset.top + tabOffset.height - visibleTabContentValue.value)
    }

    transformLeft.value = 0
    transformTop.value = alignInRange(newTransform.value)
  }
}

// ========================= Focus =========================
const focusKey = ref<string | undefined>()
const isMouse = ref(false)

const enabledTabs = computed(() => tabs.value.filter(tab => !tab.disabled).map(tab => tab.key))

function onOffset(offset: number) {
  const enabledKeys = getEnabledKeys(tabs.value)
  const currentIndex = enabledKeys.indexOf(focusKey.value || activeKey.value)
  const len = enabledKeys.length
  const nextIndex = (currentIndex + offset + len) % len
  focusKey.value = enabledKeys[nextIndex]
}

function handleRemoveTab(removalKey: string | undefined, e: MouseEvent | KeyboardEvent) {
  if (!removalKey)
    return
  const removeTab = tabs.value.find(t => t.key === removalKey)
  const removable = removeTab && !removeTab.disabled && (removeTab.closable || editable.value)
  if (removable) {
    e.preventDefault()
    e.stopPropagation()
    editable.value?.onEdit('remove', { key: removalKey, event: e as any })
    const enabledKeys = getEnabledKeys(tabs.value)
    const removeIndex = enabledKeys.indexOf(removalKey)
    if (removeIndex === enabledKeys.length - 1)
      onOffset(-1)
    else onOffset(1)
  }
}

function handleMouseDown(key: string, e: MouseEvent) {
  isMouse.value = true
  if (e.button === 1)
    handleRemoveTab(key, e)
}

function handleKeyDown(e: KeyboardEvent) {
  const { code } = e

  const isRTL = rtl.value && tabPositionTopOrBottom.value
  const firstEnabledTab = enabledTabs.value[0]
  const lastEnabledTab = enabledTabs.value[enabledTabs.value.length - 1]

  switch (code) {
    // LEFT
    case 'ArrowLeft': {
      if (tabPositionTopOrBottom.value) {
        onOffset(isRTL ? 1 : -1)
      }
      break
    }

    // RIGHT
    case 'ArrowRight': {
      if (tabPositionTopOrBottom.value) {
        onOffset(isRTL ? -1 : 1)
      }
      break
    }

    // UP
    case 'ArrowUp': {
      e.preventDefault()
      if (!tabPositionTopOrBottom.value) {
        onOffset(-1)
      }
      break
    }

    // DOWN
    case 'ArrowDown': {
      e.preventDefault()
      if (!tabPositionTopOrBottom.value) {
        onOffset(1)
      }
      break
    }

    // HOME
    case 'Home': {
      e.preventDefault()
      focusKey.value = firstEnabledTab
      break
    }

    // END
    case 'End': {
      e.preventDefault()
      focusKey.value = lastEnabledTab
      break
    }

    // Enter & Space
    case 'Enter':
    case 'Space': {
      e.preventDefault()
      props.onTabClick?.(focusKey.value ?? activeKey.value, e)
      break
    }
    // Backspace
    case 'Backspace':
    case 'Delete': {
      handleRemoveTab(focusKey.value, e)
      break
    }
  }
}

const isHorizontal = computed(() => tabPositionTopOrBottom.value)
const navClass = computed(() => [
  `${prefixCls.value}-nav`,
  className.value,
  tabsClassNames.value?.header,
])
const navStyle = computed(() => ({
  ...(styles.value?.header || {}),
  ...(style.value || {}),
}))
const navListClass = computed(() => `${prefixCls.value}-nav-list`)

function onItemClick(key: string, e: MouseEvent | KeyboardEvent) {
  onTabClick.value?.(key, e as any)
}

function getEnabledKeys(list: Tab[]) {
  return list.filter(t => !t.disabled).map(t => t.key)
}

function onItemBlur() {
  focusKey.value = undefined
}

function onTabFocus(key: string) {
  if (!isMouse.value) {
    focusKey.value = key
    // Keyboard focus needs an immediate, non-animated scroll. Mouse-triggered
    // focus runs before mouseup/click; scrolling here can move the clicked tab,
    // and locking animation can make the later click-triggered scroll jump.
    scrollToTab(key)
    doLockAnimation()
  }
  const wrap = tabsWrapperRef.value
  if (!wrap)
    return
  if (!rtl.value)
    wrap.scrollLeft = 0
  wrap.scrollTop = 0
}

// =========================== Tabs ===========================
const gutterStyle = computed(() => isHorizontal.value
  ? { marginInlineStart: tabBarGutter.value }
  : { marginTop: tabBarGutter.value })
const tabClassNames = computed(() => ({ item: tabsClassNames.value?.item, remove: tabsClassNames.value?.remove }))
const tabStyles = computed(() => ({ item: styles.value?.item, remove: styles.value?.remove }))

function onTabMouseUp() {
  isMouse.value = false
}

// One set of handlers per key, so that a tab whose state did not change keeps equal props
function createTabHandlers(key: string) {
  return {
    onClick: (e: MouseEvent | KeyboardEvent) => onItemClick(key, e),
    onKeyDown: handleKeyDown,
    onFocus: () => onTabFocus(key),
    onBlur: onItemBlur,
    onMouseDown: (e: MouseEvent) => handleMouseDown(key, e),
    onMouseUp: onTabMouseUp,
  }
}
let tabHandlers = new Map<string, ReturnType<typeof createTabHandlers>>()

// The items can be plain objects that are changed in place, so the nodes read them
// again whenever the parent changes anything of the nav
const renderedTabs = computed(() => {
  Object.values(props)
  return tabs.value.map(tab => ({ ...tab }))
})

function renderTabNodes(renderWrapper?: (node: any) => any) {
  const handlers: typeof tabHandlers = new Map()
  const tabCount = enabledTabs.value.length

  const nodes = renderedTabs.value.map((tab, i) => {
    const { key } = tab
    const keyHandlers = tabHandlers.get(key) ?? createTabHandlers(key)
    handlers.set(key, keyHandlers)

    return h(TabNode, {
      id: id.value,
      prefixCls: prefixCls.value,
      key,
      tab,
      className: tabClassNames.value.item,
      style: i === 0 ? undefined : gutterStyle.value,
      classNames: tabClassNames.value,
      styles: tabStyles.value,
      closable: tab.closable,
      editable: editable.value,
      active: key === activeKey.value,
      focus: key === focusKey.value,
      renderWrapper,
      removeAriaLabel: locale.value?.removeAriaLabel,
      tabCount,
      currentPosition: i + 1,
      ...keyHandlers,
    })
  })

  tabHandlers = handlers
  return nodes
}

// Cached, because the nav list renders again for every measure, scroll and ink bar change
const tabNodes = computed(() => renderTabNodes(children.value ?? undefined))

const activeTabOffset = computed(() => tabOffsets.value.get(activeKey.value)!)

const inkStyle = useIndicator({
  activeTabOffset,
  horizontal: isHorizontal,
  indicator,
  rtl,
})

// ========================== Measure ==========================
function getTabSize(tab: HTMLElement, containerRect: { left: number, top: number }) {
  const { offsetWidth, offsetHeight, offsetTop, offsetLeft } = tab
  const { width, height, left, top } = tab.getBoundingClientRect()
  if (Math.abs(width - offsetWidth) < 1)
    return [width, height, left - containerRect.left, top - containerRect.top]
  return [offsetWidth, offsetHeight, offsetLeft, offsetTop]
}

function getSize(refObj: Ref<HTMLElement | null>) {
  const el = refObj.value
  const { offsetWidth = 0, offsetHeight = 0 } = el || {}
  if (el) {
    const { width, height } = el.getBoundingClientRect()
    if (Math.abs(width - offsetWidth) < 1)
      return [width, height]
  }
  return [offsetWidth, offsetHeight]
}

function updateTabSizes() {
  const nextSizes = (() => {
    const newSizes = new Map<string, { width: number, height: number, left: number, top: number }>()
    const listRect = tabListRef.value?.getBoundingClientRect?.()
    tabs.value.forEach(({ key }) => {
      const listEl = tabListRef.value
      const btnNode = listEl?.querySelector?.(
        `[data-node-key="${genDataNodeKey(key)}"]`,
      ) as HTMLElement | null
      if (btnNode && listRect) {
        const [width, height, left, top] = getTabSize(btnNode, listRect as any)
        newSizes.set(key, { width, height, left, top })
      }
    })
    return newSizes
  })()

  // Every resize report measures again, mostly with the same result
  if (stringify(nextSizes) !== stringify(tabSizes.value)) {
    tabSizes.value = nextSizes
  }
}

function measureListHolder() {
  const containerSize = getSize(containerRef)
  const extraLeftEl = (extraLeftRef.value as any)?.extraContentRef as HTMLElement | null
  const extraRightEl = (extraRightRef.value as any)?.extraContentRef as HTMLElement | null
  const extraLeftSize = extraLeftEl ? getSize({ value: extraLeftEl } as any) : [0, 0]
  const extraRightSize = extraRightEl ? getSize({ value: extraRightEl } as any) : [0, 0]
  containerExcludeExtraSize.value = [
    containerSize[0] - extraLeftSize[0] - extraRightSize[0],
    containerSize[1] - extraLeftSize[1] - extraRightSize[1],
  ]

  const opEl = operationsRef.value?.operationNodeRef as HTMLElement | null
  operationSize.value = opEl ? getSize({ value: opEl } as any) as any : [0, 0]

  const tabListEl = tabListRef.value
  const tabContentFullSize = tabListEl ? getSize({ value: tabListEl } as any) : [0, 0]
  const addEl = (innerAddButtonRef.value as any)?.buttonRef as HTMLElement | null
  addSize.value = addEl ? getSize({ value: addEl } as any) as any : [0, 0]
  tabContentSize.value = [
    tabContentFullSize[0] - addSize.value[0],
    tabContentFullSize[1] - addSize.value[1],
  ]

  updateTabSizes()
}

// The three observers below report the same layout one after another, measure it once
let measurePending = false
function onListHolderResize() {
  if (measurePending)
    return
  measurePending = true
  Promise.resolve().then(() => {
    measurePending = false
    measureListHolder()
  })
}

onMounted(updateTabSizes)

watch(() => tabs.value.map(t => t.key).join('_'), () => {
  nextTick(() => {
    updateTabSizes()
  })
})

watch([activeKey, scrollPosition, () => transformComputed.value.transformMin, () => transformComputed.value.transformMax, visibleTabContentValue, tabOffsets], () => {
  scrollToTab()
})

watch(rtl, () => {
  onListHolderResize()
})
</script>

<template>
  <ResizeObserver @resize="onListHolderResize">
    <div
      ref="containerRef" :class="navClass" :style="navStyle" role="tablist"
      :aria-orientation="isHorizontal ? 'horizontal' : 'vertical'" @keydown="() => {
        doLockAnimation()
      }"
    >
      <ExtraContent ref="extraLeftRef" position="left" :prefix-cls="prefixCls" :extra="extra" />
      <ResizeObserver @resize="onListHolderResize">
        <div
          ref="tabsWrapperRef" :class="[
            wrapPrefix,
            {
              [`${wrapPrefix}-ping-left`]: pingLeft,
              [`${wrapPrefix}-ping-right`]: pingRight,
              [`${wrapPrefix}-ping-top`]: pingTop,
              [`${wrapPrefix}-ping-bottom`]: pingBottom,
            },
          ]"
        >
          <ResizeObserver @resize="onListHolderResize">
            <div
              ref="tabListRef" :class="navListClass" :style="{
                transform: `translate(${transformLeft}px, ${transformTop}px)`,
                transition: lockAnimation ? 'none' : undefined,
              }"
            >
              <!-- The parent can replace the slot function without any reactive change, so it is not cached -->
              <RenderComponent :render="!children && $slots.default ? renderTabNodes(createSlotWrapper()) : tabNodes" />
              <AddButton
                ref="innerAddButtonRef" :prefix-cls="prefixCls" :locale="locale" :editable="editable" :style="{
                  ...(tabs.length === 0 ? {} : (isHorizontal ? { marginInlineStart: tabBarGutter } : { marginTop: tabBarGutter })),
                  visibility: hasDropdown ? 'hidden' : null,
                } as CSSProperties"
              />

              <div
                :class="[
                  `${prefixCls}-ink-bar`,
                  tabsClassNames?.indicator,
                  { [`${prefixCls}-ink-bar-animated`]: animated?.inkBar },
                ]" :style="{ ...inkStyle, ...styles?.indicator }"
              />
            </div>
          </ResizeObserver>
        </div>
      </ResizeObserver>

      <OperationNode
        ref="operationsRef" :remove-aria-label="locale?.removeAriaLabel" :prefix-cls="prefixCls"
        :tabs="hiddenTabs"
        :class-name="[tabsClassNames?.operations, !hasDropdown ? operationsHiddenClassName : undefined]"
        :popup-style="styles?.popup" :tab-moving="!!lockAnimation"
        :class-names="{ remove: tabsClassNames?.remove }"
        :styles="{ remove: styles?.remove }"
        v-bind="{ id, rtl, tabBarGutter: tabBarGutterProp, activeKey, mobile, more, editable, locale, onTabClick, getPopupContainer, popupClassName }"
      />

      <ExtraContent ref="extraRightRef" position="right" :prefix-cls="prefixCls" :extra="extra" />
    </div>
  </ResizeObserver>
</template>
