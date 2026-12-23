<script setup lang="ts">
import type { StarProps } from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import Star from './Star.vue'

/** A star that goes through `characterRender`. */
defineOptions({ name: 'RateStarRender', inheritAttrs: false })

const props = withDefaults(defineProps<StarProps>(), {
  allowHalf: undefined,
  disabled: undefined,
  character: undefined,
  focused: undefined,
})

const renderNode = useRenderNode()

function getStarProps() {
  const { value, index, prefixCls, allowHalf, disabled, character, onClick, onHover, focused, count } = props
  return { value, index, prefixCls, allowHalf, disabled, character, onStarClick: onClick, onHover, focused, count }
}

const renderStar = () => props.characterRender!(createNode(Star, getStarProps), props)
</script>

<template>
  <component :is="renderNode(renderStar)" />
</template>
