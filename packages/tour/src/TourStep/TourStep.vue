<script setup lang="ts">
import type { DefaultPanelProps } from '../interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { useAttrs } from 'vue'
import DefaultPanel from './DefaultPanel.vue'
import getPanelProps from './getPanelProps'

defineOptions({ name: 'TourStep', inheritAttrs: false })

const props = withDefaults(defineProps<DefaultPanelProps>(), {
  arrow: undefined,
  description: undefined,
  mask: undefined,
  scrollIntoViewOptions: undefined,
  closeIcon: undefined,
  closable: undefined,
})
defineSlots<{ default?: (props: DefaultPanelProps) => any }>()

const attrs = useAttrs()
const renderNode = useRenderNode()

function renderDefaultPanel() {
  return createNode(DefaultPanel, () => ({ ...props }))
}

/** Through one function: with `v-if` the panel of the user would lose its key. */
function renderPanelNode() {
  const { renderPanel } = props
  // Only the given panel may depend on the step here: Vapor creates the nodes again for each change
  return typeof renderPanel === 'function'
    ? renderNode(renderPanel, getPanelProps(props, attrs), props.current!)
    : renderNode(renderDefaultPanel)
}
</script>

<template>
  <slot v-bind="getPanelProps(props, attrs)">
    <component :is="renderPanelNode()" />
  </slot>
</template>
