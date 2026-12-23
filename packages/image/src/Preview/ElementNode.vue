<script setup lang="ts">
import type { ElementNodeOptions } from './useElementNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** The element of a default node in Vapor, see `useElementNode`. */
defineOptions({ name: 'ImagePreviewElementNode', inheritAttrs: false })

const props = defineProps<{
  tag: ElementNodeOptions['tag']
  getProps: ElementNodeOptions['getProps']
  getContent?: ElementNodeOptions['getContent']
  getChildren?: ElementNodeOptions['getChildren']
  setNode?: ElementNodeOptions['setNode']
}>()

const renderNode = useRenderNode()

let own: any
function setOwn(el: any) {
  props.setNode?.(el, own)
  own = el
}
</script>

<template>
  <img v-if="tag === 'img'" :ref="setOwn" v-bind="getProps()">
  <button v-else-if="tag === 'button'" v-bind="getProps()">
    <component :is="renderNode(getContent?.())" />
  </button>
  <div v-else v-bind="getProps()">
    <component :is="renderNode(getChildren)" />
  </div>
</template>
