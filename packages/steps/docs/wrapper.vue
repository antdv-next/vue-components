<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Steps from '../src'
import StepIcon from './parts/StepIcon.vue'

const items = [
  { title: 'Default icon', content: 'Left as it is' },
  { title: 'Own icon', content: 'Has its own class', classNames: { icon: 'own-icon' }, styles: { title: { color: 'green' } } },
]

function iconRender(originNode: any, { index, components }: any) {
  return index === 0
    ? originNode
    : createNode(components.Icon, undefined, { default: () => createNode(StepIcon, () => ({ index, status: 'finish' })) })
}

function itemWrapperRender(node: any) {
  return [node, ' (after the wrapper)']
}
</script>

<template>
  <Steps
    orientation="vertical"
    :items="items"
    :styles="{ itemIcon: { outline: '1px dashed gray' } }"
    :icon-render="iconRender"
    :item-wrapper-render="itemWrapperRender"
  />
</template>
