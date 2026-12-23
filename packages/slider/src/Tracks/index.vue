<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { OnStartMove } from '../interface'
import { classNames as cls } from '@v-c/util'
import { computed } from 'vue'
import { useInjectSlider } from '../context'
import { getIndex } from '../util'
import Track from './Track.vue'

export interface TracksProps {
  prefixCls: string
  trackStyle?: CSSProperties | CSSProperties[]
  values: number[]
  onStartMove?: OnStartMove
  startPoint?: number
}

defineOptions({ name: 'Tracks' })

const props = defineProps<TracksProps>()

const sliderContext = useInjectSlider()

// =========================== List ===========================
const trackList = computed(() => {
  const { range, min } = sliderContext.value
  const { values } = props
  if (!range) {
    // null value do not have track
    if (values.length === 0) {
      return []
    }

    const startValue = props.startPoint ?? min
    const endValue = values[0]

    return [{ start: Math.min(startValue, endValue), end: Math.max(startValue, endValue) }]
  }

  // Multiple
  const list: { start: number, end: number }[] = []

  for (let i = 0; i < values.length - 1; i += 1) {
    list.push({ start: values[i], end: values[i + 1] })
  }

  return list
})

// rc-slider#1069: any disabled handle locks the whole track-drag path,
// since dragging the track moves every handle in lock-step and we cannot
// honour the disabled-anchor semantics there.
const hasDisabledHandle = computed(() => {
  const { isHandleDisabled } = sliderContext.value
  return props.values.some((_, index) => isHandleDisabled(index))
})
const dragDisabled = computed(() => !!props.onStartMove && hasDisabledHandle.value)
</script>

<template>
  <template v-if="sliderContext.included">
    <Track
      v-if="trackList.length && (sliderContext.classNames.tracks || sliderContext.styles.tracks)"
      :index="0"
      :prefix-cls="prefixCls"
      :start="trackList[0].start"
      :end="trackList[trackList.length - 1].end"
      :replace-cls="cls(sliderContext.classNames.tracks, `${prefixCls}-tracks`)"
      :style="sliderContext.styles.tracks"
      :drag-disabled="dragDisabled"
    />
    <Track
      v-for="({ start, end }, index) in trackList"
      :key="index"
      :index="index"
      :prefix-cls="prefixCls"
      :style="[getIndex(trackStyle, index), sliderContext.styles.track]"
      :start="start"
      :end="end"
      :drag-disabled="dragDisabled"
      :on-start-move="hasDisabledHandle ? undefined : onStartMove"
    />
  </template>
</template>
