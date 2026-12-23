<script setup lang="ts">
import VirtualList from '../../src'
import Wrapper from './Wrapper'

defineProps<{ list: any, listStyle: any, render: (props: any) => any }>()
</script>

<template>
  <Wrapper>
    <VirtualList v-bind="list" :style="listStyle">
      <template #default="{ item }">
        <component :is="render({ item })" />
      </template>
    </VirtualList>
  </Wrapper>
</template>
