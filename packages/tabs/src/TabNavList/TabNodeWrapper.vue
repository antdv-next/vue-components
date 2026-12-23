<script setup lang="ts">
import type { Tab, TabNodeProps } from '../interface'
import type { RenderTabWrapper } from './interface'
import createNode from '@v-c/util/dist/createNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import { genDataNodeKey } from '../utils'
import TabNode from './TabNode.vue'

/** A tab inside of what the default tab bar was given by its slots or `children`. */
defineOptions({ name: 'TabNodeWrapper', inheritAttrs: false })

const props = defineProps<{
  tab: Tab
  index: number
  renderWrapper: RenderTabWrapper
  getTabProps: (tab: Tab, index: number) => TabNodeProps
}>()

const renderNode = useRenderNode()

const info = {
  get tab() {
    return props.tab
  },
  get index() {
    return props.index
  },
  // Virtual DOM users tell the tabs apart by the `key` or `data-node-key` of the node
  get node() {
    return createNode(TabNode, () => ({
      'key': props.tab.key,
      'data-node-key': genDataNodeKey(props.tab.key),
      ...props.getTabProps(props.tab, props.index),
    }))
  },
}
</script>

<template>
  <component :is="renderNode(renderWrapper, info)" />
</template>
