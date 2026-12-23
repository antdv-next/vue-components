<script setup lang="ts">
/** The element of a handle in Vapor, where only a component can be a default node. */
defineOptions({ inheritAttrs: false })

defineProps<{
  setNode: (el: any) => void
}>()
</script>

<template>
  <div :ref="setNode" v-bind="$attrs" />
</template>
