<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { RenderNode } from './interface'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import useContent from './hooks/useContent'

export interface TransBtnProps {
  className: string
  style?: CSSProperties
  customizeIcon?: RenderNode
  customizeIconProps?: any
  /** The text without a custom icon or a slot */
  defaultIcon?: string
  onMouseDown?: (event: MouseEvent) => void
  onClick?: (event: MouseEvent) => void
}

/**
 * Small wrapper for Select icons (clear/arrow/etc.).
 * Prevents default mousedown to avoid blurring or caret moves, and
 * renders a custom icon or a fallback icon span.
 */
defineOptions({ name: 'TransBtn', inheritAttrs: false })

const props = withDefaults(defineProps<TransBtnProps>(), {
  customizeIcon: undefined,
})

const renderNode = useRenderNode()
const icon = useContent(() => props.customizeIcon, () => props.customizeIconProps)

function getIconClass() {
  return props.className.split(/\s+/).map(cls => `${cls}-icon`).join(' ')
}

function onInternalMouseDown(event: MouseEvent) {
  event.preventDefault()
  props.onMouseDown?.(event)
}
</script>

<template>
  <span
    :class="className"
    :style="{ userSelect: 'none', WebkitUserSelect: 'none', ...style }"
    unselectable="on"
    aria-hidden="true"
    @mousedown="onInternalMouseDown"
    @click="onClick?.($event)"
  >
    <component :is="icon.getNode()" v-if="icon.read() !== undefined" :key="icon.getKey()" />
    <span v-else-if="defaultIcon && !$slots.default" :class="getIconClass()">{{ defaultIcon }}</span>
    <span v-else :class="getIconClass()"><component :is="renderNode($slots.default)" /></span>
  </span>
</template>
