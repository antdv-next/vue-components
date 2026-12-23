<script setup lang="ts">
import type { HsbaColorType } from '../interface'
import { computed } from 'vue'
import { Color } from '../color'
import { generateColor } from '../util'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  colors: (Color | string)[]
  direction?: string
  type?: HsbaColorType
  prefixCls?: string
}>()

const gradientColors = computed(() => {
  const { colors, type } = props
  return colors
    .map((color, idx) => {
      let result = generateColor(color)
      if (type === 'alpha' && idx === colors.length - 1) {
        result = new Color(result.setA(1))
      }
      return result.toRgbString()
    })
    .join(',')
})
</script>

<template>
  <div
    :class="`${prefixCls}-gradient`"
    :style="{
      position: 'absolute',
      inset: 0,
      background: `linear-gradient(${direction ?? 'to right'}, ${gradientColors})`,
    }"
  >
    <slot />
  </div>
</template>
