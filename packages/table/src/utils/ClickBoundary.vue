<script setup lang="ts">
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** Keeps clicks on the content from the row around it. */
defineProps<{ content?: any }>()

const renderNode = useRenderNode()
</script>

<template>
  <span @click.stop>
    <component :is="renderNode(content)" />
  </span>
</template>
