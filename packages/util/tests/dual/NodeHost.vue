<script setup lang="ts">
import useRenderNode from '../../src/hooks/useRenderNode'

withDefaults(defineProps<{ node: any, args?: any[], show?: boolean }>(), { show: true })
const renderNode = useRenderNode()
</script>

<template>
  <div>
    <component :is="renderNode(node, ...(args ?? []))" v-if="show" />
  </div>
</template>
