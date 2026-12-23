<script setup lang="ts">
import createNode from '../../src/createNode'
import useRenderNode from '../../src/hooks/useRenderNode'
import Child from './Child.vue'

const props = defineProps<{ itemRender: (node: any) => any, label?: string, onLife?: (change: number) => void }>()
const renderNode = useRenderNode()
const render = () => props.itemRender(createNode(Child, () => ({ label: props.label, onLife: props.onLife })))
</script>

<template>
  <div>
    <component :is="renderNode(render)" />
  </div>
</template>
