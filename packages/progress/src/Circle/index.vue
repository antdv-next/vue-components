<script setup lang="ts">
import type { BaseStrokeColorType, ProgressProps } from '../interface'
import { computed, useAttrs } from 'vue'
import { useTransitionDuration } from '../common'
import useId from '../hooks/useId'
import getIndeterminateCircle from '../utils/getIndeterminateCircle'
import PtgCircle from './PtgCircle.vue'
import { getCircleStyle, VIEW_BOX_SIZE } from './util'

defineOptions({ name: 'Circle', inheritAttrs: false })

const props = withDefaults(defineProps<ProgressProps>(), {
  percent: 0,
  prefixCls: 'vc-progress',
  strokeColor: '#2db7f5',
  strokeLinecap: 'round',
  strokeWidth: 1,
  railColor: '#D9D9D9',
  railWidth: 1,
  gapPosition: 'bottom',
  loading: false,
})

function toArray<T>(value: T | T[]): T[] {
  const mergedValue = value ?? []
  return Array.isArray(mergedValue) ? mergedValue : [mergedValue]
}

// A template cannot contain a literal `<style>`
const styleTag = 'style'

const attrs = useAttrs()
const halfSize = VIEW_BOX_SIZE / 2
const setPathRef = useTransitionDuration()
const mergedId = useId(props.id)
const gradientId = `${mergedId}-gradient`

// Bound by hand: Vapor does not bring back `role` when one that fell through is removed.
// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
const rootAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  const { onClick, transition } = props
  return {
    ...(onClick && { onClick }),
    ...(transition !== undefined && { transition }),
    ...rest,
  }
})

const percentList = computed(() => toArray(props.percent))
const strokeColorList = computed(() => toArray<BaseStrokeColorType>(props.strokeColor))
const mergedStrokeLinecap = computed(() =>
  strokeColorList.value.some(color => color && typeof color === 'object') ? 'butt' : props.strokeLinecap)

const step = computed(() => {
  const { steps } = props
  return typeof steps === 'object' ? steps ?? undefined : { count: steps!, gap: 2 }
})

/** Everything the tracks share. Kept apart so that a new `percent` does not redo it. */
const geometry = computed(() => {
  const { gapPosition, strokeWidth } = props
  const gapDegree = props.gapDegree ?? 0
  const radius = halfSize - strokeWidth / 2
  const perimeter = Math.PI * 2 * radius
  const perimeterWithoutGap = perimeter * ((360 - gapDegree) / 360)
  const rotateDeg = gapDegree > 0 ? 90 + gapDegree / 2 : -90
  return {
    radius,
    gapDegree,
    perimeterWithoutGap,
    getStyle: (offset: number, percent: number, color: BaseStrokeColorType, linecap: ProgressProps['strokeLinecap'], stepSpace?: number) =>
      getCircleStyle(perimeter, perimeterWithoutGap, offset, percent, rotateDeg, gapDegree, gapPosition, color, linecap, strokeWidth, stepSpace),
  }
})

const railStyle = computed(() => ({
  ...geometry.value.getStyle(0, 100, props.railColor, mergedStrokeLinecap.value),
  ...props.styles?.rail,
}))

const indeterminate = computed(() => getIndeterminateCircle({ id: mergedId, loading: props.loading }))

const tracks = computed(() => {
  const { getStyle } = geometry.value
  const { indeterminateStyleProps } = indeterminate.value
  const colors = strokeColorList.value
  let stackPtg = 0
  return percentList.value
    .map((ptg, index) => {
      const color = colors[index] || colors[colors.length - 1]!
      const style = {
        ...getStyle(stackPtg, ptg, color, mergedStrokeLinecap.value),
        ...indeterminateStyleProps,
        ...props.styles?.track,
      }
      stackPtg += ptg
      return { index, ptg, color, style }
    })
    .reverse()
})

const stepTracks = computed(() => {
  const { count, gap } = step.value!
  const { getStyle, perimeterWithoutGap } = geometry.value
  // only show the first percent when pass steps
  const current = Math.round(count * (percentList.value[0]! / 100))
  const stepPtg = 100 / count

  let stackPtg = 0
  return Array.from({ length: count }, (_, index) => {
    const color = index <= current - 1 ? strokeColorList.value[0]! : props.railColor
    const style = getStyle(stackPtg, stepPtg, color, 'butt', gap)
    stackPtg += ((perimeterWithoutGap - (style.strokeDashoffset as number) + gap) * 100)
      / perimeterWithoutGap
    return {
      stroke: color && typeof color === 'object' ? `url(#${gradientId})` : undefined,
      style: { ...style, ...props.styles?.track },
    }
  })
})
</script>

<template>
  <svg
    role="presentation"
    v-bind="rootAttrs"
    :class="[`${prefixCls}-circle`, classNames?.root, className, $attrs.class]"
    :viewBox="`0 0 ${VIEW_BOX_SIZE} ${VIEW_BOX_SIZE}`"
    :style="[styles?.root, $attrs.style as any]"
    :id="id"
  >
    <template v-if="step?.count">
      <circle
        v-for="(track, index) in stepTracks"
        :key="index"
        :ref="el => setPathRef(el, index)"
        :class="[`${prefixCls}-circle-path`, classNames?.track]"
        :r="geometry.radius"
        :cx="halfSize"
        :cy="halfSize"
        :stroke="track.stroke"
        :stroke-width="strokeWidth"
        :opacity="1"
        :style="track.style"
      />
    </template>
    <template v-else>
      <circle
        :class="[`${prefixCls}-circle-rail`, classNames?.rail]"
        :r="geometry.radius"
        :cx="halfSize"
        :cy="halfSize"
        :stroke="railColor"
        :stroke-linecap="mergedStrokeLinecap"
        :stroke-width="railWidth ?? strokeWidth"
        :style="railStyle"
      />
      <PtgCircle
        v-for="track in tracks"
        :key="track.index"
        :color="track.color"
        :ptg="track.ptg"
        :radius="geometry.radius"
        :class-name="classNames?.track"
        :prefix-cls="prefixCls"
        :gradient-id="track.index === 0 ? gradientId : `${gradientId}-${track.index}`"
        :circle-style="track.style"
        :stroke-linecap="mergedStrokeLinecap"
        :stroke-width="strokeWidth"
        :gap-degree="geometry.gapDegree"
        :size="VIEW_BOX_SIZE"
      />
    </template>
    <component :is="styleTag" v-if="indeterminate.indeterminateStyleAnimation">
      {{ indeterminate.indeterminateStyleAnimation }}
    </component>
  </svg>
</template>
