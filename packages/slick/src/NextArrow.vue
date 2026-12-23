<script setup lang="ts">
import type { ArrowProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { computed } from 'vue'
import { canGoNext } from './utils/innerSliderUtils'
import { getArrowProps, isCustomNode } from './utils/nodeUtils'

defineOptions({ name: 'NextArrow' })

const props = withDefaults(defineProps<ArrowProps>(), {
  infinite: undefined,
  centerMode: undefined,
  prevArrow: undefined,
  nextArrow: undefined,
})

const renderNode = useRenderNode()

function handleClick(e: MouseEvent) {
  e?.preventDefault()
  props.clickHandler?.({ message: 'next' }, e)
}

const disabled = computed(() => !canGoNext(props))

const arrowProps = computed(() => getArrowProps('slick-next', disabled.value, handleClick))

const customProps = computed(() => ({
  ...arrowProps.value,
  currentSlide: props.currentSlide,
  slideCount: props.slideCount,
}))
</script>

<template>
  <SlotTarget v-if="isCustomNode(nextArrow)" :bind="customProps">
    <component :is="renderNode(nextArrow)" />
  </SlotTarget>
  <button v-else type="button" v-bind="arrowProps">
    {{ 'Next' }}
  </button>
</template>
