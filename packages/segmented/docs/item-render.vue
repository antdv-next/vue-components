<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Segmented from '../src'
import Tip from './parts/Tip.vue'

const options = ['one', 'two', 'three']
function itemRender(node: any, { item }: any) {
  return createNode(Tip, () => ({ tip: `This is ${item.label}` }), { default: () => node })
}
</script>

<template>
  <p>Hover an item to see what `itemRender` adds to it.</p>
  <Segmented name="item-render" :options="options" :item-render="itemRender" />
</template>
