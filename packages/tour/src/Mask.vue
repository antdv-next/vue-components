<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { PosInfo } from './hooks/useTarget'
import type { SemanticName, TourProps } from './interface'
import Portal from '@v-c/portal'
import { clsx } from '@v-c/util'
import { useId } from 'vue'

export interface MaskProps {
  prefixCls?: string
  pos?: PosInfo | null // 获取引导卡片指向的元素
  rootClassName?: string
  showMask?: boolean
  // to fill mask color, e.g. rgba(80,0,0,0.5)
  fill?: string
  open?: boolean
  animated?: boolean | { placeholder: boolean }
  zIndex?: number
  disabledInteraction?: boolean
  classNames?: Partial<Record<SemanticName, string>>
  styles?: Partial<Record<SemanticName, CSSProperties>>
  getPopupContainer?: TourProps['getPopupContainer']
  onEsc?: (info: { top: boolean, event: KeyboardEvent }) => void
}

defineOptions({ name: 'TourMask', inheritAttrs: false })

withDefaults(defineProps<MaskProps>(), {
  showMask: undefined,
  fill: 'rgba(0,0,0,0.5)',
  open: undefined,
  animated: undefined,
  disabledInteraction: undefined,
  getPopupContainer: undefined,
})

// The last four `rect` in the template block clicks: above, left of, below and right of the target
const id = useId()
const isSafari = typeof navigator !== 'undefined' && /^((?!chrome|android).)*safari/i.test(navigator.userAgent)
const maskRectSize = isSafari
  ? { width: '100%', height: '100%' }
  : { width: '100vw', height: '100vh' }
</script>

<template>
  <Portal :open="open" :auto-lock="getPopupContainer !== false" :get-container="(getPopupContainer as any)" :on-esc="onEsc">
    <div
      :class="clsx(`${prefixCls}-mask`, rootClassName, classNames?.mask)"
      :style="{
        position: getPopupContainer === false ? 'absolute' : 'fixed',
        left: `0px`,
        right: `0px`,
        top: `0px`,
        bottom: `0px`,
        zIndex,
        pointerEvents: pos && !disabledInteraction ? 'none' : 'auto',
        ...($attrs.style as CSSProperties),
        ...styles?.mask,
      }"
    >
      <svg v-if="showMask" style="width: 100%; height: 100%;">
        <defs>
          <mask :id="`${prefixCls}-mask-${id}`">
            <rect x="0" y="0" :width="maskRectSize.width" :height="maskRectSize.height" fill="white" />
            <rect
              v-if="pos"
              :x="pos.left"
              :y="pos.top"
              :rx="pos.radius"
              :width="pos.width"
              :height="pos.height"
              fill="black"
              :class="(typeof animated === 'object' ? animated?.placeholder : animated) ? `${prefixCls}-placeholder-animated` : ''"
            />
          </mask>
        </defs>
        <rect x="0" y="0" width="100%" height="100%" :fill="fill" :mask="`url(#${prefixCls}-mask-${id})`" />

        <template v-if="pos">
          <rect fill="transparent" pointer-events="auto" x="0" y="0" width="100%" :height="Math.max(pos.top, 0)" />
          <rect fill="transparent" pointer-events="auto" x="0" y="0" :width="Math.max(pos.left, 0)" height="100%" />
          <rect fill="transparent" pointer-events="auto" x="0" :y="pos.top + pos.height" width="100%" :height="`calc(100% - ${pos.top + pos.height}px)`" />
          <rect fill="transparent" pointer-events="auto" :x="pos.left + pos.width" y="0" :width="`calc(100% - ${pos.left + pos.width}px)`" height="100%" />
        </template>
      </svg>
    </div>
  </Portal>
</template>
