<script setup lang="ts">
import Steps from '../src'
import { createIconRender } from './icon-render'

const description
  = '这里是多信息的描述啊这里是多信息的描述啊这里是多信息的描述啊这里是多信息的描述啊这里是多信息的描述啊'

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
  <Steps
    :current="2"
    status="error"
    :icon-render="iconRender"
    :items="items"
  />
</template>
