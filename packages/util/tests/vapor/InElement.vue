<script setup lang="ts">
import useRenderNode from '../../src/hooks/useRenderNode'
import SlotTarget from '../../src/SlotTarget'

/** The root in the slot stays the same, whatever `render` makes. */
defineProps<{ bind: any, render: () => any }>()
const renderNode = useRenderNode()
</script>

<template>
  <SlotTarget :bind="bind">
    <section><component :is="renderNode(render)" /></section>
  </SlotTarget>
</template>
