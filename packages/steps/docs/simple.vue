<script setup lang="ts">
import Steps from '../src'
import { createIconRender } from './icon-render'
import ControlSteps from './parts/ControlSteps.vue'

const description
  = '这里是多信息的描述啊描述啊描述啊描述啊哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶'

const titleItems = [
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

const items = [
  {
    title: '已完成',
    description,
  },
  {
    title: '进行中',
    subTitle: '剩余 00:00:07',
    description,
  },
  {
    title: '待运行',
    description,
  },
  {
    title: '待运行',
    description,
  },
]

const iconRender = createIconRender()
</script>

<template>
  <div>
    <Steps :current="1" :icon-render="iconRender" :items="titleItems" />
    <Steps :current="1" :style="{ marginTop: 40 }" :icon-render="iconRender" :items="items" />
    <Steps
      :current="1"
      :style="{ marginTop: 40 }"
      status="error"
      :icon-render="iconRender"
      :items="items"
    />
    <ControlSteps />
  </div>
</template>
