<script setup lang="ts">
import type { StepsProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Steps from '../src'
import { createIconRender } from './icon-render'
import FontIcon from './parts/FontIcon.vue'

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
]

const iconItems: StepsProps['items'] = [
  {
    title: '步骤1',
  },
  {
    title: '步骤2',
    icon: () => createNode(FontIcon, () => ({ type: 'cloud' })),
  },
  {
    title: '步骤3',
    icon: 'apple',
  },
  {
    title: '待运行',
    icon: 'github',
  },
]

const iconRender = createIconRender()
</script>

<template>
  <div>
    <Steps class-name="vc-steps-small" :current="1" :icon-render="iconRender" :items="items" />
    <Steps
      class-name="vc-steps-small"
      :current="1"
      :style="{ marginTop: 40 }"
      :icon-render="iconRender"
      :items="iconItems"
    />
  </div>
</template>
