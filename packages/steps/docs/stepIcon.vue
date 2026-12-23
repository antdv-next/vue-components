<script setup lang="ts">
import type { DemoStepIcon } from './icon-render'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'
import Highlight from './parts/Highlight.vue'

const stepIcon: DemoStepIcon = ({ status, node }) => {
  const isProcessing = status === 'process'
  return isProcessing ? createNode(Highlight, undefined, { default: () => node }) : node
}

const current = ref(0)

const items = [
  {
    title: '已完成',
  },
  {
    title: '进行中',
  },
  {
    title: '待运行',
  },
  {
    title: '待运行',
  },
  {
    title: '待运行',
  },
]

const iconRender = createIconRender({ stepIcon })
</script>

<template>
  <button type="button" @click="current = (current + 1) % 5">
    loop
  </button>
  <Steps :current="current" :icon-render="iconRender" :items="items" />
</template>
