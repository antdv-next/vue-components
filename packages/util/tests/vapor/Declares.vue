<script setup lang="ts">
import useRenderNode from '../../src/hooks/useRenderNode'

/** Keeps `label` and `click` to itself, the rest is for the node. */
defineProps<{ label?: string, node: any }>()
defineEmits<{ click: [] }>()
const renderNode = useRenderNode()
</script>

<template>
  <component :is="renderNode(node)" />
</template>
