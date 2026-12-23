<script setup lang="ts">
import type { ArrowProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { computed } from 'vue'
import { getArrowProps, isCustomNode } from './utils/nodeUtils'

defineOptions({ name: 'PrevArrow' })

const props = withDefaults(defineProps<ArrowProps>(), {
  infinite: undefined,
  centerMode: undefined,
  prevArrow: undefined,
  nextArrow: undefined,
})

const renderNode = useRenderNode()

function handleClick(e: MouseEvent) {
  e?.preventDefault()
  props.clickHandler?.({ message: 'previous' }, e)
}

const disabled = computed(() => !props.infinite
  && (props.currentSlide === 0 || props.slideCount <= props.slidesToShow))

const arrowProps = computed(() => getArrowProps('slick-prev', disabled.value, handleClick))

const customProps = computed(() => ({
  ...arrowProps.value,
  currentSlide: props.currentSlide,
  slideCount: props.slideCount,
}))
</script>

<template>
  <SlotTarget v-if="isCustomNode(prevArrow)" :bind="customProps">
    <component :is="renderNode(prevArrow)" />
  </SlotTarget>
  <button v-else type="button" v-bind="arrowProps">
    {{ 'Previous' }}
  </button>
</template>
