<script setup lang="ts">
import type { StepsProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import { ref } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'

const current = ref(0)

const items = [
  {
    title: '开发',
    description: '开发阶段：开发中',
  },
  {
    title: '测试',
    description: '测试阶段：测试中',
  },
  {
    title: '预发',
    description: '预发阶段：预发中',
  },
  {
    title: '发布',
    description: '发布阶段：发布中',
  },
]

const iconRender = createIconRender({ progressDot: true })

const itemRender: StepsProps['itemRender'] = (originNode, info) => createNode(SlotTarget, () => ({
  title: typeof info.item.description === 'string' ? info.item.description : undefined,
}), { default: () => originNode })

function onChange(val: number) {
  current.value = val
}
</script>

<template>
  <button type="button" @click="current = 0">
    Current: {{ current }}
  </button>

  <br>

  <Steps
    class-name="vc-steps-dot vc-steps-inline"
    :current="current"
    :icon-render="iconRender"
    :items="items"
    :item-render="itemRender"
    @change="onChange"
  />
</template>
