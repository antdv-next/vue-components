<script setup lang="ts">
import createNode from '../../src/createNode'
import useRenderNode from '../../src/hooks/useRenderNode'
import Child from './Child.vue'

/** The form that docs/sfc-performance.md recommends. */
const props = defineProps<{ itemRender: (item: number, info: any) => any, item: number, label?: string, onLife?: (change: number) => void, onRead?: () => void }>()
const renderNode = useRenderNode()
function originNode() {
  return createNode(Child, () => {
    props.onRead?.()
    return { label: props.label, onLife: props.onLife }
  })
}
</script>

<template>
  <div>
    <component :is="renderNode(itemRender, item, { get originNode() { return originNode() } })" />
  </div>
</template>
