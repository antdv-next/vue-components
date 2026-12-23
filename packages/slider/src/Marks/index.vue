<script setup lang="ts">
import type { InternalMarkObj } from '../interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { useInjectSlider } from '../context'
import Mark from './Mark.vue'

export interface MarksProps {
  prefixCls: string
  marks: InternalMarkObj[]
}

defineProps<MarksProps>()
const emit = defineEmits<{
  click: [value: number]
}>()
defineSlots<{
  mark?: (props: { point: number, label?: any }) => any
}>()

const sliderContext = useInjectSlider()
// The label is not the fallback content of the slot: one that renders nothing leaves the mark empty
const renderNode = useRenderNode()
</script>

<template>
  <div v-if="marks.length" :class="[`${prefixCls}-mark`, sliderContext.classNames.marks]" :style="sliderContext.styles.marks">
    <Mark
      v-for="mark in marks"
      :key="mark.value"
      :prefix-cls="`${prefixCls}-mark`"
      :style="mark.style"
      :value="mark.value"
      @click="value => emit('click', value)"
    >
      <slot v-if="$slots.mark" name="mark" :point="mark.value" :label="mark.label" />
      <component :is="renderNode(mark.label)" v-else />
    </Mark>
  </div>
</template>
