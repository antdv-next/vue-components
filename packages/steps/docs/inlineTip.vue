<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { shallowRef } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'
import Tip from './parts/Tip.vue'

const items = [
  { title: 'Develop', content: 'In development' },
  { title: 'Test', content: 'In test' },
  { title: 'Release', content: 'Being released' },
]
const current = shallowRef(0)
const iconRender = createIconRender({ progressDot: true })
const onChange = (next: number) => current.value = next

function itemRender(originNode: any, { item }: any) {
  return createNode(Tip, () => ({ tip: item.content }), { default: () => originNode })
}
</script>

<template>
  <p>`itemRender` puts every step into a component that shows its content on hover.</p>
  <Steps
    class-name="vc-steps-dot vc-steps-inline"
    :current="current"
    :items="items"
    :icon-render="iconRender"
    :item-render="itemRender"
    @change="onChange"
  />
</template>
