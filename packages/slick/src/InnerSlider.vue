<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { InnerSliderProps, SliderSlots } from './interface'
import { clsx } from '@v-c/util'
import { getStylePxValue } from '@v-c/util/dist/props-util'
import { computed } from 'vue'
import { NextArrow, PrevArrow } from './Arrows'
import defaultProps from './default-props'
import Dots from './Dots.vue'
import useInnerSlider from './hooks/useInnerSlider'
import Track from './Track.vue'

defineOptions({ name: 'InnerSlider' })

const props = withDefaults(defineProps<InnerSliderProps>(), defaultProps as object)

defineSlots<SliderSlots>()

const {
  listRef,
  trackRef,
  state,
  exposed,
  getContentVersion,
  changeSlide,
  selectHandler,
  clickHandler,
  keyHandler,
  swipeStart,
  swipeMove,
  swipeEnd,
  touchEnd,
  onDotsOver,
  onDotsLeave,
  onTrackOver,
  onTrackLeave,
} = useInnerSlider(props)

defineExpose(exposed)

function setListRef(el: any) {
  listRef.value = el
}

/** In an object, or the template would pass the element on */
const refs = { track: trackRef }

/** What the arrows and dots call. They pass the event as well. */
function handleControl(options: any) {
  changeSlide(options)
}

// In the template, the linter moves the names that never change to the front
function getClass() {
  return clsx('slick-slider', props.className, { 'slick-vertical': props.vertical, 'slick-initialized': true })
}

const slideCount = computed(() => props.slides?.length ?? 0)

const listStyle = computed<CSSProperties>(() => {
  const { vertical, centerMode, centerPadding } = props
  return {
    ...(vertical ? { height: getStylePxValue(state.listHeight) } : undefined),
    ...(centerMode === true ? { padding: vertical === false ? `0px ${centerPadding}` : `${centerPadding} 0px` } : undefined),
  }
})

const canDrag = computed(() => !props.unslick && !!props.touchMove)

// Only there when needed: the browser waits for them before it scrolls
const touchListeners = computed(() => {
  const isDragging = canDrag.value && state.dragging
  return {
    onTouchstart: canDrag.value ? swipeStart : undefined,
    onTouchmove: isDragging ? swipeMove : undefined,
    onTouchend: canDrag.value ? touchEnd : undefined,
    onTouchcancel: isDragging ? swipeEnd : undefined,
  }
})

function handleClick(e: MouseEvent) {
  if (!props.unslick)
    clickHandler(e)
}

function handleMouseDown(e: MouseEvent) {
  if (canDrag.value)
    swipeStart(e)
}

function handleMouseMove(e: MouseEvent) {
  if (canDrag.value && state.dragging)
    swipeMove(e)
}

function handleMouseUp(e: MouseEvent) {
  if (canDrag.value)
    swipeEnd(e)
}

function handleMouseLeave(e: MouseEvent) {
  if (canDrag.value && state.dragging)
    swipeEnd(e)
}

function handleKeyDown(e: KeyboardEvent) {
  if (!props.unslick && props.accessibility)
    keyHandler(e)
}

const emptyNode = null
</script>

<template>
  <div
    :class="getClass()"
    :dir="unslick ? undefined : 'ltr'"
    :style="props.style"
  >
    <PrevArrow
      v-if="!unslick && arrows"
      :infinite="infinite"
      :center-mode="centerMode"
      :current-slide="state.currentSlide"
      :slide-count="slideCount"
      :slides-to-show="slidesToShow!"
      :prev-arrow="prevArrow"
      :next-arrow="nextArrow"
      :click-handler="handleControl"
    />
    <component :is="emptyNode" v-else-if="!unslick" />
    <template v-else>
      {{ '' }}
    </template>
    <div
      :ref="setListRef"
      class="slick-list"
      :style="unslick ? undefined : listStyle"
      v-bind="touchListeners"
      @click="handleClick"
      @mousedown="handleMouseDown"
      @mousemove="handleMouseMove"
      @mouseup="handleMouseUp"
      @mouseleave="handleMouseLeave"
      @keydown="handleKeyDown"
    >
      <Track
        :fade="fade"
        :css-ease="cssEase"
        :speed="speed"
        :infinite="infinite"
        :center-mode="centerMode"
        :focus-on-select="focusOnSelect ? selectHandler : undefined"
        :current-slide="state.currentSlide"
        :lazy-load="lazyLoad"
        :lazy-loaded-list="state.lazyLoadedList"
        :rtl="rtl"
        :slide-width="state.slideWidth"
        :slide-height="state.slideHeight"
        :list-height="state.listHeight"
        :vertical="vertical"
        :slides-to-show="slidesToShow!"
        :slides-to-scroll="slidesToScroll!"
        :slide-count="slideCount"
        :track-style="state.trackStyle"
        :variable-width="variableWidth"
        :unslick="unslick"
        :center-padding="centerPadding"
        :target-slide="state.targetSlide"
        :use-c-s-s="useCSS"
        :on-mouse-enter="pauseOnHover ? onTrackOver : undefined"
        :on-mouse-leave="pauseOnHover ? onTrackLeave : undefined"
        :on-mouse-over="pauseOnHover ? onTrackOver : undefined"
        :children="slides ?? []"
        :node-ref="refs.track"
        :content-version="getContentVersion()"
        :slides-per-row="slidesPerRow"
      >
        <template #default="{ item, index, cloned }">
          <slot :item="item" :index="index" :cloned="cloned" />
        </template>
      </Track>
    </div>
    <NextArrow
      v-if="!unslick && arrows"
      :infinite="infinite"
      :center-mode="centerMode"
      :current-slide="state.currentSlide"
      :slide-count="slideCount"
      :slides-to-show="slidesToShow!"
      :prev-arrow="prevArrow"
      :next-arrow="nextArrow"
      :click-handler="handleControl"
    />
    <component :is="emptyNode" v-else-if="!unslick" />
    <template v-else>
      {{ '' }}
    </template>
    <Dots
      v-if="!unslick && dots === true && slideCount >= slidesToShow!"
      :dots-class="dotsClass!"
      :slide-count="slideCount"
      :slides-to-show="slidesToShow!"
      :current-slide="state.currentSlide"
      :slides-to-scroll="slidesToScroll!"
      :custom-paging="customPaging"
      :infinite="infinite"
      :append-dots="appendDots"
      :click-handler="handleControl"
      :on-mouse-enter="pauseOnDotsHover ? onDotsLeave : undefined"
      :on-mouse-over="pauseOnDotsHover ? onDotsOver : undefined"
      :on-mouse-leave="pauseOnDotsHover ? onDotsLeave : undefined"
    />
    <component :is="emptyNode" v-else-if="!unslick" />
    <template v-else>
      {{ '' }}
    </template>
  </div>
</template>
