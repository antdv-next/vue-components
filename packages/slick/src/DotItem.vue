<script setup lang="ts">
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** A dot that `appendDots` gets in Vapor. In the Virtual DOM it gets the `<li>` itself. */
defineOptions({ name: 'DotItem' })

defineProps<{ active: boolean, renderContent: () => any }>()

const renderNode = useRenderNode()
</script>

<template>
  <li :class="active ? 'slick-active' : ''">
    <component :is="renderNode(renderContent)" />
  </li>
</template>
