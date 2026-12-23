<script setup lang="ts">
import VirtualList from '../../src'

defineProps<{ list: any, listStyle: any, render: (props: any) => any }>()
</script>

<template>
  <VirtualList v-bind="list" :style="listStyle">
    <template #default="{ item }">
      <component :is="render({ item })" />
    </template>
  </VirtualList>
</template>
