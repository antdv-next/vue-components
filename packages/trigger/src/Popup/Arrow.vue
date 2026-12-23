<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ArrowProps } from './interface'
import { classNames } from '@v-c/util'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { computed, shallowRef } from 'vue'

defineOptions({ name: 'Arrow' })

const props = defineProps<ArrowProps>()

const renderNode = useRenderNode()

const arrowRef = shallowRef<HTMLDivElement>()

defineExpose({
  arrowRef,
})

const alignStyle = computed(() => {
  const { align, arrowPos } = props
  const { x = 0, y = 0 } = arrowPos
  // Skip if no align
  if (!align || !align.points) {
    return null
  }

  const style: CSSProperties = {
    position: 'absolute',
  }

  // Skip if no need to align
  if (align.autoArrow !== false) {
    const popupPoints = align.points[0]
    const targetPoints = align.points[1]
    const popupTB = popupPoints[0]
    const popupLR = popupPoints[1]
    const targetTB = targetPoints[0]
    const targetLR = targetPoints[1]

    // Top & Bottom
    if (popupTB === targetTB || !['t', 'b'].includes(popupTB)) {
      style.top = `${y}px`
    }
    else if (popupTB === 't') {
      style.top = 0
    }
    else {
      style.bottom = 0
    }

    // Left & Right
    if (popupLR === targetLR || !['l', 'r'].includes(popupLR)) {
      style.left = `${x}px`
    }
    else if (popupLR === 'l') {
      style.left = 0
    }
    else {
      style.right = 0
    }
  }
  return style
})
</script>

<template>
  <div
    v-if="alignStyle"
    ref="arrowRef"
    :class="classNames(`${prefixCls}-arrow`, arrow?.className)"
    :style="{ ...alignStyle, ...arrow?.style }"
  >
    <component :is="renderNode(arrow?.content)" />
  </div>
</template>
