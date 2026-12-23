<script setup lang="ts">
import Steps from '../src'
import { createIconRender } from './icon-render'

const description
  = '这里是多信息的描述啊描述啊描述啊描述啊哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶'

const items = [
  {
    title: '已完成',
    description,
  },
  {
    title: '进行中',
    description,
  },
  {
    title: '进行中',
    description,
    style: { fontWeight: 'bold', fontStyle: 'italic' },
  },
  {
    title: '待运行',
    description,
  },
]

const iconRender = createIconRender()
</script>

<template>
  <Steps
    :current="1"
    :icon-render="iconRender"
    :items="items"
  />
</template>
