<script setup lang="ts">
import useRenderNode from '../../src/hooks/useRenderNode'

/** Roots that a component gets no attributes on. */
defineProps<{ kind: string, node: () => any, more?: boolean }>()
const renderNode = useRenderNode()
</script>

<template>
  <slot v-if="kind === 'slot'" />
  <Teleport v-else-if="kind === 'teleport'" to="body">
    <em class="child">x</em>
  </Teleport>
  <template v-else-if="kind === 'two'">
    <em class="child">x</em>
    <i v-if="more" />
  </template>
  <component :is="renderNode(node)" v-else />
</template>
