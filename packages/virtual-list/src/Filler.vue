<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { InnerProps } from './interface'
import ResizeObserver from '@v-c/resize-observer'
import { computed, shallowRef } from 'vue'

defineOptions({ name: 'Filler' })

const props = defineProps<{
  prefixCls?: string
  /** Virtual filler height. Should be `count * itemMinHeight` */
  height?: number
  /** Set offset of visible items. Should be the top of start item position */
  offsetY?: number
  offsetX?: number
  onInnerResize?: () => void
  innerProps?: InnerProps
  rtl?: boolean
  /** What follows the rows, for `<component :is>`. */
  renderExtra: () => any
}>()

const innerRef = shallowRef<HTMLDivElement>()

const outerStyle = computed<CSSProperties>(() => props.offsetY === undefined
  ? {}
  : {
      height: `${props.height}px`,
      position: 'relative',
      overflow: 'hidden',
    })

const innerStyle = computed<CSSProperties>(() => {
  const res: CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
  }

  if (props.offsetY !== undefined) {
    Object.assign(res, {
      transform: `translateY(${props.offsetY}px)`,
      [props.rtl ? 'marginRight' : 'marginLeft']: `-${props.offsetX || 0}px`,
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
    })
  }

  return res
})

function onResize({ offsetHeight }: { offsetHeight: number }) {
  if (offsetHeight)
    props.onInnerResize?.()
}

defineExpose({
  innerElement: innerRef,
})
</script>

<template>
  <div :style="outerStyle">
    <ResizeObserver @resize="onResize">
      <div
        ref="innerRef"
        :style="innerStyle"
        :class="prefixCls ? `${prefixCls}-holder-inner` : undefined"
        v-bind="innerProps"
      >
        <slot />
        <component :is="renderExtra()" />
      </div>
    </ResizeObserver>
  </div>
</template>
