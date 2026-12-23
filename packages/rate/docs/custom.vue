<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Rate from '../src'
import Titled from './parts/Titled.vue'

const texts = ['terrible', 'bad', 'normal', 'good', 'wonderful']

// The star is a component in Vapor, so it goes into the slot of another one
function renderStar(star: any, { index = 0 }: { index?: number }) {
  return createNode(Titled, () => ({ title: texts[index] }), { default: () => star })
}
</script>

<template>
  <Rate :character-render="renderStar" allow-half :default-value="2" style="font-size: 32px" />
</template>
