<script setup lang="ts">
import type { Key } from '@v-c/util/dist/type'
import type { CSSProperties } from 'vue'
import type { OverflowProps, OverflowSlots } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { createElementRef } from '@v-c/util/dist/vnode'
import { computed, shallowRef, useAttrs, watchEffect } from 'vue'
import { INVALIDATE, RESPONSIVE } from './constants'
import hasNode from './hasNode'
import useEffectState, { useBatcher } from './hooks/useEffectState'
import Item from './Item.vue'
import Measured from './Measured.vue'
import OverflowContextProvider from './OverflowContextProvider.vue'

defineOptions({ name: 'Overflow', inheritAttrs: false })

const props = withDefaults(defineProps<Omit<OverflowProps, 'class' | 'style'>>(), {
  prefixCls: 'vc-overflow',
  data: () => [],
  itemWidth: 10,
  // Its type includes booleans, which are `false` when not passed
  renderRest: undefined,
})

const emit = defineEmits<{ visibleChange: [visibleCount: number] }>()

const slots = defineSlots<OverflowSlots & Record<string, any>>()

const attrs = useAttrs()
const renderNode = useRenderNode()

const notifyEffectUpdate = useBatcher()

const [containerWidth, setContainerWidth] = useEffectState<number | null>(
  notifyEffectUpdate,
  null,
)
const getMergedContainerWidth = () => containerWidth.value || 0

const [itemWidths, setItemWidths] = useEffectState<Map<Key, number>>(
  notifyEffectUpdate,
  new Map<Key, number>(),
)

const [prevRestWidth, setPrevRestWidth] = useEffectState<number>(
  notifyEffectUpdate,
  0,
)
const [restWidth, setRestWidth] = useEffectState<number>(notifyEffectUpdate, 0)

const [prefixWidth, setPrefixWidth] = useEffectState<number>(notifyEffectUpdate, 0)
const [suffixWidth, setSuffixWidth] = useEffectState<number>(notifyEffectUpdate, 0)

const suffixFixedStart = shallowRef<number | null>(null)

const displayCount = shallowRef<number | null>(null)
const mergedDisplayCount = computed(() => {
  if (displayCount.value === null && props.ssr === 'full') {
    return Number.MAX_SAFE_INTEGER
  }

  return displayCount.value || 0
})

const restReady = shallowRef(false)

const itemPrefixCls = computed(() => `${props.prefixCls}-item`)

// Always use the max width to avoid blink
const getMergedRestWidth = () => Math.max(prevRestWidth.value!, restWidth.value!)

// ================================= Data =================================
const data = computed(() => props.data ?? [])
const isResponsive = computed(() => props.maxCount === RESPONSIVE)
const shouldResponsive = computed(() => !!data.value.length && isResponsive.value)
const invalidate = computed(() => props.maxCount === INVALIDATE)

/**
 * When is `responsive`, we will always render rest node to get the real width of it for calculation
 */
const showRest = computed(
  () =>
    shouldResponsive.value
    || (typeof props.maxCount === 'number' && data.value.length > props.maxCount),
)

const mergedData = computed(() => {
  let items = data.value

  if (shouldResponsive.value) {
    if (containerWidth.value === null && props.ssr === 'full') {
      items = data.value
    }
    else {
      const mergedItemWidth = props.itemWidth ?? 10
      const maxLen = Math.min(
        data.value.length,
        getMergedContainerWidth() / mergedItemWidth,
      )
      items = data.value.slice(0, Math.floor(maxLen))
    }
  }
  else if (typeof props.maxCount === 'number') {
    items = data.value.slice(0, props.maxCount)
  }

  return items
})

const omittedItems = computed(() => {
  if (shouldResponsive.value) {
    return data.value.slice(mergedDisplayCount.value + 1)
  }
  return data.value.slice(mergedData.value.length)
})

// ================================= Item =================================
function getKey(item: any, index: number): Key {
  const { itemKey } = props
  if (typeof itemKey === 'function') {
    return itemKey(item)
  }
  if (itemKey != null) {
    return item?.[itemKey] ?? index
  }
  return index
}

function updateDisplayCount(
  count: number,
  suffixFixedStartVal: number | null | undefined,
  notReady?: boolean,
) {
  if (
    displayCount.value === count
    && (suffixFixedStartVal === undefined || suffixFixedStartVal === suffixFixedStart.value)
  ) {
    return
  }

  displayCount.value = count
  if (!notReady) {
    restReady.value = count < data.value.length - 1
    props.onVisibleChange?.(count)
    emit('visibleChange', count)
  }

  if (suffixFixedStartVal !== undefined) {
    suffixFixedStart.value = suffixFixedStartVal
  }
}

// ================================= Size =================================
function onOverflowResize(_: object, element: HTMLElement) {
  setContainerWidth(element.clientWidth)
}

function registerSize(key: Key, width: number | null) {
  setItemWidths((origin) => {
    const clone = new Map(origin || [])

    if (width === null) {
      clone.delete(key)
    }
    else {
      clone.set(key, width)
    }
    return clone
  })
}

function registerOverflowSize(_: Key, width: number | null) {
  setRestWidth(width ?? 0)
  setPrevRestWidth(restWidth.value!)
}

function registerPrefixSize(_: Key, width: number | null) {
  setPrefixWidth(width ?? 0)
}

function registerSuffixSize(_: Key, width: number | null) {
  setSuffixWidth(width ?? 0)
}

// ================================ Effect ================================
function getItemWidth(index: number) {
  const key = getKey(mergedData.value[index], index)
  return itemWidths.value?.get(key)
}

watchEffect(
  () => {
    const container = getMergedContainerWidth()
    const rest = getMergedRestWidth()
    const list = mergedData.value

    if (container && typeof rest === 'number' && list) {
      let totalWidth = prefixWidth.value! + suffixWidth.value!

      const len = list.length
      const lastIndex = len - 1

      // When data count change to 0, reset this since not loop will reach
      if (!len) {
        updateDisplayCount(0, null)
        return
      }

      for (let i = 0; i < len; i += 1) {
        let currentItemWidth = getItemWidth(i)

        // Fully will always render
        if (props.ssr === 'full') {
          currentItemWidth = currentItemWidth || 0
        }

        // Break since data not ready
        if (currentItemWidth === undefined) {
          updateDisplayCount(i - 1, undefined, true)
          break
        }

        // Find best match
        totalWidth += currentItemWidth

        if (
          // Only one means `totalWidth` is the final width
          (lastIndex === 0 && totalWidth <= container)
          // Last two width will be the final width
          || (i === lastIndex - 1 && totalWidth + getItemWidth(lastIndex)! <= container)
        ) {
          // Additional check if match the end
          updateDisplayCount(lastIndex, null)
          break
        }
        else if (totalWidth + rest > container) {
          // Can not hold all the content to show rest
          updateDisplayCount(
            i - 1,
            totalWidth - currentItemWidth - suffixWidth.value! + restWidth.value!,
          )
          break
        }
      }

      // Without a suffix this has no effect, so whether its slot is empty does not matter
      if ((props.suffix ?? slots.suffix) && getItemWidth(0)! + suffixWidth.value! > container) {
        suffixFixedStart.value = null
      }
    }
  },
  { flush: 'post' },
)

// ================================ Expose ================================
const nativeElement = shallowRef<HTMLElement | null>(null)
/** One for each place of the root: Vapor sets the ref of the next one before it clears the former. */
function createRootRef() {
  let own: HTMLElement | null = null
  const updateElement = (element: HTMLElement | null) => {
    if (element || nativeElement.value === own)
      nativeElement.value = element
    own = element
  }
  let setComponent: ((node: any) => void) | undefined

  return (node: any) => {
    if (setComponent || (node && !(node instanceof Element))) {
      setComponent ??= createElementRef(updateElement)
      setComponent(node)
    }
    else {
      updateElement(node)
    }
  }
}
const setElement = createRootRef()
const setMeasuredElement = createRootRef()

defineExpose({
  /** The root element. Vapor has no `$el` to get it from. */
  nativeElement,
})

// ================================ Render ================================
const displayRest = computed(() => restReady.value && !!omittedItems.value.length)

function getSuffixStyle(): CSSProperties | undefined {
  if (suffixFixedStart.value === null || !shouldResponsive.value)
    return
  // rc-overflow#60: use logical inset start so RTL layouts mirror correctly.
  return {
    position: 'absolute',
    top: 0,
    insetInlineStart: `${suffixFixedStart.value}px`,
  }
}

function getItemSharedProps() {
  return {
    prefixCls: itemPrefixCls.value,
    responsive: shouldResponsive.value,
    component: props.itemComponent,
    invalidate: invalidate.value,
  }
}

const getRestOrder = () => displayRest.value ? mergedDisplayCount.value : Number.MAX_SAFE_INTEGER

function getRestContext() {
  return {
    ...getItemSharedProps(),
    order: getRestOrder(),
    class: `${itemPrefixCls.value}-rest`,
    registerSize: registerOverflowSize,
    display: displayRest.value,
  }
}

function getItemContext(item: any, index: number) {
  return {
    ...getItemSharedProps(),
    order: index,
    item,
    itemKey: getKey(item, index),
    registerSize,
    display: index <= mergedDisplayCount.value,
  }
}

function defaultRenderRest(omittedItems: any[]) {
  return `+ ${omittedItems.length} ...`
}

// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
function getRootAttrs() {
  const { class: classAttr, style, ...restAttrs } = attrs
  return {
    ...isResponsive.value && {
      measuredIs: props.component,
      measuredRef: setMeasuredElement,
      measuredDisabled: !shouldResponsive.value,
      onMeasured: onOverflowResize,
    },
    class: [!invalidate.value && props.prefixCls, classAttr],
    style: style as any,
    ...restAttrs,
  }
}
</script>

<template>
  <component
    :is="isResponsive ? Measured : component ?? 'div'"
    :ref="isResponsive ? undefined : setElement"
    v-bind="getRootAttrs()"
  >
    <Item
      v-if="hasNode($slots.prefix ?? prefix)"
      :prefix-cls="itemPrefixCls"
      :component="itemComponent"
      :invalidate="invalidate"
      :responsive="isResponsive"
      :responsive-disabled="!shouldResponsive"
      :order="-1"
      :class="`${itemPrefixCls}-prefix`"
      :register-size="registerPrefixSize"
      display
    >
      <slot name="prefix">
        <component :is="renderNode(prefix)" />
      </slot>
    </Item>

    <template v-if="!($slots.rawItem || ($slots.renderRawItem ?? renderRawItem) || $slots.item)">
      <Item
        v-for="(item, index) in mergedData"
        :prefix-cls="itemPrefixCls"
        :responsive="shouldResponsive"
        :component="itemComponent"
        :invalidate="invalidate"
        :key="getKey(item, index)"
        :order="index"
        :item="item"
        :render-item="$slots.renderItem ?? renderItem"
        :item-key="getKey(item, index)"
        :register-size="registerSize"
        :display="index <= mergedDisplayCount"
      />
    </template>
    <template v-else-if="$slots.rawItem">
      <OverflowContextProvider
        v-for="(item, index) in mergedData"
        :key="getKey(item, index)"
        :value="getItemContext(item, index)"
      >
        <slot name="rawItem" :item="item" :index="index" />
      </OverflowContextProvider>
    </template>
    <template v-else-if="$slots.renderRawItem ?? renderRawItem">
      <OverflowContextProvider
        v-for="(item, index) in mergedData"
        :key="getKey(item, index)"
        :value="getItemContext(item, index)"
      >
        <component :is="renderNode($slots.renderRawItem ?? renderRawItem, item, index)" />
      </OverflowContextProvider>
    </template>
    <template v-else>
      <Item
        v-for="(item, index) in mergedData"
        :prefix-cls="itemPrefixCls"
        :responsive="shouldResponsive"
        :component="itemComponent"
        :invalidate="invalidate"
        :key="getKey(item, index)"
        :order="index"
        :item="item"
        :item-key="getKey(item, index)"
        :register-size="registerSize"
        :display="index <= mergedDisplayCount"
      >
        <slot name="item" :item="item" :index="index" />
      </Item>
    </template>

    <Item
      v-if="showRest && !($slots.rawRest ?? $slots.renderRawRest ?? renderRawRest)"
      :prefix-cls="itemPrefixCls"
      :responsive="shouldResponsive"
      :component="itemComponent"
      :invalidate="invalidate"
      :order="getRestOrder()"
      :class="`${itemPrefixCls}-rest`"
      :register-size="registerOverflowSize"
      :display="displayRest"
    >
      <slot name="rest" :omitted-items="omittedItems">
        <component :is="renderNode($slots.renderRest ?? renderRest ?? defaultRenderRest, omittedItems)" />
      </slot>
    </Item>
    <OverflowContextProvider v-else-if="showRest" :value="getRestContext()">
      <slot name="rawRest" :omitted-items="omittedItems">
        <component :is="renderNode($slots.renderRawRest ?? renderRawRest, omittedItems)" />
      </slot>
    </OverflowContextProvider>

    <Item
      v-if="hasNode($slots.suffix ?? suffix)"
      :prefix-cls="itemPrefixCls"
      :component="itemComponent"
      :invalidate="invalidate"
      :responsive="isResponsive"
      :responsive-disabled="!shouldResponsive"
      :order="mergedDisplayCount"
      :class="`${itemPrefixCls}-suffix`"
      :register-size="registerSuffixSize"
      display
      :style="getSuffixStyle()"
    >
      <slot name="suffix">
        <component :is="renderNode(suffix)" />
      </slot>
    </Item>

    <slot v-if="$slots.default" />
  </component>
</template>
