<script setup lang="ts">
import useRenderNode from '@v-c/util/dist/hooks/useRenderNode'

/** Declares `click` itself, so the listener of the slider is not for the node at its root. */
defineProps<{ render: (press: () => void) => any }>()
const emit = defineEmits<{ click: [] }>()
const renderNode = useRenderNode()
</script>

<template>
  <component :is="renderNode(render, () => emit('click'))" />
</template>
