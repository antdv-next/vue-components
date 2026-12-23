<script setup lang="ts">
import type { PopupProps } from './interface'
import { useResizeObserver } from '@v-c/resize-observer'
import { nextTick, onBeforeUnmount, shallowRef, toRef, watch } from 'vue'
import { usePickerContext } from '../context'
import PanelContainer from './PanelContainer.vue'

defineOptions({ name: 'Popup', inheritAttrs: false })

const props = defineProps<PopupProps>()

const ctx = usePickerContext()

const rtl = toRef(() => props.state.direction === 'rtl')
const range = toRef(() => props.state.range)

// ========================= Refs =========================
const arrowRef = shallowRef<HTMLDivElement>()
const wrapperRef = shallowRef<HTMLDivElement>()
const containerRef = shallowRef<HTMLDivElement>()

function setContainer(element: HTMLDivElement | undefined) {
  containerRef.value = element
}

// ======================== Offset ========================
const containerWidth = shallowRef(0)
const containerOffset = shallowRef(0)
const arrowOffset = shallowRef(0)

useResizeObserver(range, containerRef, (info) => {
  if (info.width) {
    containerWidth.value = info.width
  }
})

let retryTimes = 0
let retryId: number

// Function to calculate and update offsets
function calculateOffsets() {
  if (!range.value || !wrapperRef.value) {
    return
  }

  const [activeInputLeft, activeInputRight, selectorWidth] = props.state.activeInfo || [0, 0, 0]
  const arrowWidth = arrowRef.value?.offsetWidth || 0
  const wrapperRect = wrapperRef.value.getBoundingClientRect()

  // If wrapper is not ready (height is 0 or off-screen), retry
  if (!wrapperRect.height || wrapperRect.right < 0) {
    if (retryTimes > 0) {
      retryTimes -= 1
      // Use requestAnimationFrame to retry in next frame
      retryId = requestAnimationFrame(calculateOffsets)
    }
    return
  }

  // Arrow Offset
  const nextArrowOffset
    = (rtl.value ? activeInputRight - arrowWidth : activeInputLeft) - wrapperRect.left
  arrowOffset.value = nextArrowOffset

  // Container Offset
  if (containerWidth.value && containerWidth.value < selectorWidth) {
    const offset = rtl.value
      ? wrapperRect.right - (activeInputRight - arrowWidth + containerWidth.value)
      : activeInputLeft + arrowWidth - wrapperRect.left - containerWidth.value

    containerOffset.value = Math.max(0, offset)
  }
  else {
    containerOffset.value = 0
  }
}

onBeforeUnmount(() => cancelAnimationFrame(retryId))

// Watch for activeInfo changes and trigger recalculation
watch(
  () => props.state.activeInfo,
  async () => {
    retryTimes = 10
    // Wait for DOM update then calculate
    await nextTick()
    calculateOffsets()
  },
  { immediate: true },
)

// Also watch for other dependencies that should trigger recalculation
watch(
  [rtl, containerWidth, range],
  async () => {
    await nextTick()
    calculateOffsets()
  },
  { flush: 'post' },
)
</script>

<template>
  <div
    v-if="state.range"
    ref="wrapperRef"
    :class="[`${ctx.prefixCls}-range-wrapper`, `${ctx.prefixCls}-${state.picker}-range-wrapper`]"
  >
    <div ref="arrowRef" :class="`${ctx.prefixCls}-range-arrow`" :style="{ left: `${arrowOffset}px` }" />
    <PanelContainer :state="state" :offset="containerOffset" :on-container="setContainer" />
  </div>
  <PanelContainer v-else :state="state" />
</template>
