<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ProgressProps, StrokeColorObject } from '../interface'
import { computed } from 'vue'

export interface PtgCircleProps {
  prefixCls: string
  gradientId: string
  ptg: number
  radius: number
  strokeLinecap: ProgressProps['strokeLinecap']
  strokeWidth: ProgressProps['strokeWidth']
  size: number
  color?: string | StrokeColorObject
  gapDegree: number
  className?: string
  circleStyle?: CSSProperties
}

defineOptions({ name: 'PtgCircle', inheritAttrs: false })

const props = defineProps<PtgCircleProps>()

function getPtgColors(color: StrokeColorObject, scale: number) {
  return Object.keys(color).map((key) => {
    const parsedKey = Number.parseFloat(key)
    const ptgKey = `${Math.floor(parsedKey * scale)}%`

    return `${color[key]} ${ptgKey}`
  }).join(', ')
}

const gradient = computed(() => {
  const { color, gapDegree, gradientId } = props
  if (!color || typeof color !== 'object')
    return null

  const fromDeg = gapDegree ? `${180 + gapDegree / 2}deg` : '0deg'
  return {
    maskId: `${gradientId}-conic`,
    conic: `conic-gradient(from ${fromDeg}, ${getPtgColors(color, (360 - gapDegree) / 360)})`,
    linear: `linear-gradient(to ${gapDegree ? 'bottom' : 'top'}, ${getPtgColors(color, 1)})`,
  }
})
</script>

<template>
  <circle
    v-if="!gradient"
    :class="[`${prefixCls}-circle-path`, className]"
    :r="radius"
    :cx="size / 2"
    :cy="size / 2"
    :stroke-linecap="strokeLinecap"
    :stroke-width="strokeWidth"
    :opacity="ptg === 0 ? 0 : 1"
    :style="circleStyle"
  />
  <template v-else>
    <mask :id="gradient.maskId">
      <circle
        :class="[`${prefixCls}-circle-path`, className]"
        :r="radius"
        :cx="size / 2"
        :cy="size / 2"
        stroke="#FFF"
        :stroke-linecap="strokeLinecap"
        :stroke-width="strokeWidth"
        :opacity="ptg === 0 ? 0 : 1"
        :style="circleStyle"
      />
    </mask>
    <foreignObject :x="0" :y="0" :width="size" :height="size" :mask="`url(#${gradient.maskId})`">
      <div :style="{ width: '100%', height: '100%', background: gradient.linear }">
        <div :style="{ width: '100%', height: '100%', background: gradient.conic }" />
      </div>
    </foreignObject>
  </template>
</template>
