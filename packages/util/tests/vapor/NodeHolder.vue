<script setup lang="ts">
import useRenderNode from '../../src/hooks/useRenderNode'

/** Nothing but the node, so that attributes are for that. */
defineProps<{ node: any }>()
const renderNode = useRenderNode()
</script>

<template>
  <component :is="renderNode(node)" />
</template>
