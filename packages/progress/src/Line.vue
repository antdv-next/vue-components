<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ProgressProps } from './interface'
import { computed, useAttrs } from 'vue'
import { useTransitionDuration } from './common'
import useId from './hooks/useId'
import getIndeterminateLine from './utils/getIndeterminateLine'

defineOptions({ name: 'Line', inheritAttrs: false })

const props = withDefaults(defineProps<ProgressProps>(), {
  percent: 0,
  prefixCls: 'vc-progress',
  strokeColor: '#2db7f5',
  strokeLinecap: 'round',
  strokeWidth: 1,
  railColor: '#D9D9D9',
  railWidth: 1,
  loading: false,
})

// A template cannot contain a literal `<style>`
const styleTag = 'style'

const attrs = useAttrs()
const setPathRef = useTransitionDuration()
const mergedId = useId(props.id)

// The attributes of the root, without `class`, which Line has always ignored.
// Destructuring also tracks `attrs`: the Virtual DOM does not track listing keys.
const rootAttrs = computed(() => {
  const { class: _class, style: _style, ...rest } = attrs
  return props.onClick ? { onClick: props.onClick, ...rest } : rest
})

const percentList = computed(() => Array.isArray(props.percent) ? props.percent : [props.percent])

const pathString = computed(() => {
  const { strokeLinecap, strokeWidth } = props
  const center = strokeWidth / 2
  const right = 100 - strokeWidth / 2
  return `M ${strokeLinecap === 'round' ? center : 0},${center}
         L ${strokeLinecap === 'round' ? right : 100},${center}`
})

const indeterminate = computed(() => getIndeterminateLine({
  id: mergedId,
  loading: props.loading,
  percent: props.loading ? percentList.value[0]! : 0,
  strokeLinecap: props.strokeLinecap,
  strokeWidth: props.strokeWidth,
}))

const tracks = computed(() => {
  const { strokeColor, strokeLinecap, strokeWidth, transition, styles } = props
  const { indeterminateStyleProps } = indeterminate.value
  const strokeColorList = Array.isArray(strokeColor) ? strokeColor : [strokeColor]
  let dashPercent = 1
  if (strokeLinecap === 'round')
    dashPercent = 1 - strokeWidth / 100
  else if (strokeLinecap === 'square')
    dashPercent = 1 - strokeWidth / 2 / 100

  let stackPtg = 0
  return percentList.value.map((ptg, index) => {
    const style: CSSProperties = {
      strokeDasharray: `${ptg * dashPercent}px, 100px`,
      strokeDashoffset: `-${stackPtg}px`,
      transition: transition
        || 'stroke-dashoffset 0.3s ease 0s, stroke-dasharray .3s ease 0s, stroke 0.3s linear',
      ...indeterminateStyleProps,
      ...styles?.track,
    }
    stackPtg += ptg
    return {
      color: (strokeColorList[index] || strokeColorList[strokeColorList.length - 1]) as string,
      style,
    }
  })
})
</script>

<template>
  <svg
    role="presentation"
    v-bind="rootAttrs"
    :class="[`${prefixCls}-line`, classNames?.root, className]"
    preserveAspectRatio="none"
    :viewBox="`0 0 100 ${strokeWidth}`"
    :style="[styles?.root, $attrs.style as any]"
    :id="id"
  >
    <path
      :class="[`${prefixCls}-line-rail`, classNames?.rail]"
      :d="pathString"
      :stroke-linecap="strokeLinecap"
      :stroke="railColor"
      :stroke-width="railWidth ?? strokeWidth"
      fill-opacity="0"
      :style="styles?.rail"
    />
    <path
      v-for="(track, index) in tracks"
      :key="index"
      :ref="el => setPathRef(el, index)"
      :class="[`${prefixCls}-line-path`, classNames?.track]"
      :d="pathString"
      :stroke-linecap="strokeLinecap"
      :stroke="track.color"
      :stroke-width="strokeWidth"
      fill-opacity="0"
      :style="track.style"
    />
    <component :is="styleTag" v-if="indeterminate.indeterminateStyleAnimation">
      {{ indeterminate.indeterminateStyleAnimation }}
    </component>
  </svg>
</template>
