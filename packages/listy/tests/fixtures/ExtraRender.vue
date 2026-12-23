<script setup lang="ts">
import type { ExtraRenderInfo } from '@v-c/virtual-list'
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** Renders `extraRender` the way the virtual list does. */
defineProps<{ extraRender: (info: ExtraRenderInfo) => any, info: ExtraRenderInfo }>()

const renderNode = useRenderNode()
</script>

<template>
  <component :is="renderNode(extraRender, info)" />
</template>
