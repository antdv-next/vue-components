<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { PopupProps } from './interface'
import { clsx } from '@v-c/util'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { usePickerContext } from '../context'
import PanelLayout from './PanelLayout.vue'
import trackOpen from './trackOpen'

export interface PanelContainerProps extends PopupProps {
  offset?: number
  onContainer?: (element: HTMLDivElement | undefined) => void
}

defineOptions({ name: 'PanelContainer', inheritAttrs: false })

const props = withDefaults(defineProps<PanelContainerProps>(), { offset: 0 })

const ctx = usePickerContext()
const renderNode = useRenderNode()

function setContainer(element: any) {
  props.state.onContainer(element ?? undefined)
  props.onContainer?.(element ?? undefined)
}

function getContainerStyle(): CSSProperties {
  const margin = `${props.offset}px`
  return {
    ...(props.state.direction === 'rtl'
      ? { marginRight: margin, marginLeft: 'auto' }
      : { marginLeft: margin, marginRight: 'auto' }),
    ...ctx.value.styles.popup?.container,
  }
}

function renderPanel() {
  trackOpen(props.state)
  return props.state.panelRender!(createNode(PanelLayout, () => ({ state: props.state })))
}
</script>

<template>
  <div
    :ref="setContainer"
    tabindex="-1"
    :class="clsx(
      `${ctx.prefixCls}-panel-container`,
      `${ctx.prefixCls}-${state.internalMode}-panel-container`,
      ctx.classNames.popup?.container,
    )"
    :style="getContainerStyle()"
    @mousedown.prevent
    @focusin="state.onFocus"
    @focusout="state.onBlur"
  >
    <component :is="renderNode(renderPanel)" v-if="state.panelRender" />
    <PanelLayout v-else :state="state" />
  </div>
</template>
