<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed } from 'vue'
import { useInjectSlider } from '../context'
import { getDirectionStyle } from '../util'

export interface MarkProps {
  prefixCls: string
  value: number
  style?: CSSProperties
}

const props = defineProps<MarkProps>()
const emit = defineEmits<{
  click: [value: number]
}>()

const sliderContext = useInjectSlider()

const markClass = computed(() => {
  const { value } = props
  const { includedStart, includedEnd, included, classNames } = sliderContext.value
  const textCls = `${props.prefixCls}-text`
  return [textCls, classNames?.mark, included && includedStart <= value && value <= includedEnd && `${textCls}-active`]
})

// Semantic styles < position < per mark `style`
const markStyle = computed(() => {
  const { min, max, direction, styles } = sliderContext.value
  return { ...styles?.mark, ...getDirectionStyle(direction, props.value, min, max), ...props.style }
})
</script>

<template>
  <span
    :class="markClass"
    :style="markStyle"
    @mousedown.stop
    @click="emit('click', value)"
  >
    <slot />
  </span>
</template>
