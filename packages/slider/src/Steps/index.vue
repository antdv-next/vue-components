<script setup lang="ts">
import type { InternalMarkObj } from '../interface'
import type { DotProps } from './Dot.vue'
import { computed } from 'vue'
import { useInjectSlider } from '../context'
import Dot from './Dot.vue'

export interface StepsProps {
  prefixCls: string
  marks: InternalMarkObj[]
  dots?: boolean
  activeStyle?: DotProps['activeStyle']
}

const props = defineProps<StepsProps>()

const sliderContext = useInjectSlider()

const stepDots = computed<number[]>(() => {
  const { max, min, step } = sliderContext.value
  const { marks, dots } = props

  const dotSet = new Set<number>()

  // Add marks
  marks.forEach((mark) => {
    dotSet.add(mark.value)
  })

  // Fill dots
  if (dots && step !== null) {
    let current = min
    while (current <= max) {
      dotSet.add(current)
      current += step!
    }
  }

  return Array.from(dotSet)
})
</script>

<template>
  <div :class="`${prefixCls}-step`">
    <Dot
      v-for="dotValue in stepDots"
      :key="dotValue"
      :prefix-cls="prefixCls"
      :value="dotValue"
      :active-style="activeStyle"
    />
  </div>
</template>
