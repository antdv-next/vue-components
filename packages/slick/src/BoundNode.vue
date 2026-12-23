<script setup lang="ts">
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'

/** Renders what a function returns with more props. The Virtual DOM clones it instead. */
defineOptions({ name: 'BoundNode' })

defineProps<{ bind: Record<string, any>, render: () => any }>()

const renderNode = useRenderNode()
</script>

<template>
  <SlotTarget :bind="bind">
    <component :is="renderNode(render)" />
  </SlotTarget>
</template>
