<script setup lang="ts">
import type { SliderProps, SliderSlots } from './interface'
import useSlider from './hooks/useSlider'
import useSlides from './hooks/useSlides'
import InnerSlider from './InnerSlider.vue'

defineOptions({ name: 'Slider' })

const props = withDefaults(defineProps<SliderProps>(), {
  accessibility: undefined,
  adaptiveHeight: undefined,
  arrows: undefined,
  autoplay: undefined,
  centerMode: undefined,
  dots: undefined,
  draggable: undefined,
  fade: undefined,
  focusOnSelect: undefined,
  infinite: undefined,
  lazyLoad: undefined,
  nextArrow: undefined,
  pauseOnDotsHover: undefined,
  pauseOnFocus: undefined,
  pauseOnHover: undefined,
  prevArrow: undefined,
  rtl: undefined,
  swipe: undefined,
  swipeToSlide: undefined,
  touchMove: undefined,
  useCSS: undefined,
  useTransform: undefined,
  variableWidth: undefined,
  vertical: undefined,
  verticalSwiping: undefined,
  waitForAnimate: undefined,
  unslick: undefined,
})

const slots = defineSlots<SliderSlots>()

const { innerSliderRef, settings, exposed } = useSlider(props)
const { renderChildren, getSliderProps } = useSlides(props, slots, settings)

defineExpose(exposed)

function setInnerSlider(slider: any) {
  innerSliderRef.value = slider
}
</script>

<template>
  <div v-if="settings === 'unslick'" :class="`regular slider ${className || ''}`">
    <component :is="renderChildren()" v-if="renderChildren" />
    <template v-else>
      <template v-for="(item, index) in items" :key="index">
        <slot :item="item" :index="index" :cloned="false" />
      </template>
    </template>
  </div>
  <InnerSlider v-else :ref="setInnerSlider" :style="props.style" v-bind="getSliderProps()">
    <template #default="{ item, index, cloned }">
      <slot :item="item" :index="index" :cloned="cloned" />
    </template>
  </InnerSlider>
</template>
