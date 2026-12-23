<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { OnStartMove } from '../interface'
import { computed } from 'vue'
import { useInjectSlider } from '../context'
import { getOffset } from '../util'

export interface TrackProps {
  prefixCls: string
  /** Replace with origin prefix concat className */
  replaceCls?: string
  start: number
  end: number
  index: number
  onStartMove?: OnStartMove
  dragDisabled?: boolean
}

defineOptions({ name: 'Track', inheritAttrs: false })

const props = defineProps<TrackProps>()

const sliderContext = useInjectSlider()

// ============================ Events ============================
function onInternalStartMove(e: MouseEvent | TouchEvent) {
  if (props.dragDisabled) {
    // Don't let a blocked track drag start a single-handle drag on the slider.
    e.stopPropagation()
    return
  }
  if (!sliderContext.value.disabled && props.onStartMove) {
    props.onStartMove(e, -1)
  }
}

// ============================ Render ============================
const className = computed(() => {
  const { prefixCls, replaceCls, index, onStartMove } = props
  if (replaceCls) {
    return replaceCls
  }
  const { range, classNames } = sliderContext.value
  const trackPrefixCls = `${prefixCls}-track`
  return [
    trackPrefixCls,
    range && `${trackPrefixCls}-${index + 1}`,
    onStartMove && `${trackPrefixCls}-draggable`,
    classNames.track,
  ]
})

const positionStyle = computed<CSSProperties>(() => {
  const { direction, min, max } = sliderContext.value
  const offsetStart = getOffset(props.start, min, max) * 100
  const offsetEnd = getOffset(props.end, min, max) * 100
  const position = `${offsetStart}%`
  const size = `${offsetEnd - offsetStart}%`

  switch (direction) {
    case 'rtl':
      return { right: position, width: size }

    case 'btt':
      return { bottom: position, height: size }

    case 'ttb':
      return { top: position, height: size }

    default:
      return { left: position, width: size }
  }
})
</script>

<template>
  <div
    :class="className"
    :style="[positionStyle, $attrs.style as any]"
    @mousedown="onInternalStartMove"
  />
</template>
