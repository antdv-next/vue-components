<script setup lang="ts">
/** The list item in Vapor. The Virtual DOM creates its vnode in `usePaginationItem.ts`. */
defineOptions({ name: 'PaginationItem' })

defineProps<{
  getAttrs: () => Record<string, any>
  getContent: () => any
}>()
</script>

<template>
  <li v-bind="getAttrs()">
    <component :is="getContent()" />
  </li>
</template>
