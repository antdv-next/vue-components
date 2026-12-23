<script setup lang="ts">
import type { StepItemProps } from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { mergeProps } from 'vue'
import StepWrapper from './StepWrapper.vue'

/** The element of a step, i.e. what `itemRender` gets. */
defineOptions({ name: 'StepItem', inheritAttrs: false })

const props = defineProps<StepItemProps>()
const renderNode = useRenderNode()

function renderWrapper() {
  return props.itemWrapperRender?.(createNode(StepWrapper, () => props.wrapperProps))
}
</script>

<template>
  <component :is="itemComponent" v-bind="mergeProps(itemAttrs, $attrs)">
    <component :is="renderNode(renderWrapper)" v-if="itemWrapperRender" />
    <StepWrapper v-else v-bind="wrapperProps" />
  </component>
</template>
