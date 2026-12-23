<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { computed } from 'vue'
import { useInjectSlider } from '../context'
import { getDirectionStyle } from '../util'

export interface DotProps {
  prefixCls: string
  value: number
  activeStyle?: CSSProperties | ((dotValue: number) => CSSProperties)
}

const props = defineProps<DotProps>()

const sliderContext = useInjectSlider()

const active = computed(() => {
  const { included, includedStart, includedEnd } = sliderContext.value
  return included && includedStart <= props.value && props.value <= includedEnd
})

const dotStyle = computed(() => {
  const { min, max, direction } = sliderContext.value
  const { value, activeStyle } = props
  const positionStyle = getDirectionStyle(direction, value, min, max)
  return active.value
    ? { ...positionStyle, ...(typeof activeStyle === 'function' ? activeStyle(value) : activeStyle) }
    : positionStyle
})
</script>

<template>
  <span :class="active ? `${prefixCls}-dot ${prefixCls}-dot-active` : `${prefixCls}-dot`" :style="dotStyle" />
</template>
