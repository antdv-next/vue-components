<script setup lang="ts">
import type { DotsProps } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed } from 'vue'
import useDots from './hooks/useDots'
import { getDotCount, isDotActive } from './utils/dotUtils'

defineOptions({ name: 'Dots' })

const props = withDefaults(defineProps<DotsProps>(), { infinite: undefined })

const renderNode = useRenderNode()

const dotCount = computed(() => getDotCount(props))

const listProps = computed(() => ({
  class: props.dotsClass,
  onMouseenter: props.onMouseEnter,
  onMouseover: props.onMouseOver,
  onMouseleave: props.onMouseLeave,
}))

function handleClick(index: number, e?: MouseEvent) {
  e?.preventDefault()
  props.clickHandler?.({
    message: 'dots',
    index,
    slidesToScroll: props.slidesToScroll,
    currentSlide: props.currentSlide,
  }, e)
}

const { renderPaging, renderList } = useDots(props, dotCount, listProps, handleClick)
</script>

<template>
  <component :is="renderNode(renderList)" v-if="appendDots" />
  <ul v-else style="display: block" v-bind="listProps">
    <li v-for="n in dotCount" :key="n" :class="isDotActive(props, n - 1) ? 'slick-active' : ''">
      <component :is="renderNode(renderPaging, n - 1)" v-if="customPaging" />
      <button v-else @click="handleClick(n - 1, $event)">
        {{ n }}
      </button>
    </li>
  </ul>
</template>
