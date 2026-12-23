<script setup lang="ts">
import type { CustomNodeProps } from './CustomNode'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotRoot from '@v-c/util/dist/SlotRoot'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { resolveToElement } from '@v-c/util/dist/vnode'
import { computed, isVNode } from 'vue'
import { isCreatedNode } from '../utils/commonUtil'

/** Vapor only, see `CustomNode.vapor.ts`: a DOM node or an instance cannot be created with props. */
defineOptions({ name: 'CustomNode', inheritAttrs: false })

const props = defineProps<CustomNodeProps>()

const renderNode = useRenderNode()

// A vnode of the interop plugin takes props like a component
const isCreated = computed(() => !isVNode(props.node) && isCreatedNode(props.node))

/** What a component exposes, with the element that a ref does not have in Vapor. */
function onRoot(root: any, _key: PropertyKey, exposed?: any) {
  if (!exposed || resolveToElement(exposed)) {
    props.setRef(exposed ?? root)
    return
  }
  props.setRef(new Proxy(exposed, {
    get: (target, key) => key === 'nativeElement' ? root : Reflect.get(target, key),
    has: (target, key) => key === 'nativeElement' || Reflect.has(target, key),
  }))
}
</script>

<template>
  <SlotTarget v-if="isCreated" :bind="bind" :on-root="onRoot">
    <component :is="renderNode(node)" />
  </SlotTarget>
  <SlotRoot v-else :on-root="onRoot">
    <component :is="node" v-bind="bind" />
  </SlotRoot>
</template>
