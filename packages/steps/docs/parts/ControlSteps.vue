<script setup lang="ts">
import { ref } from 'vue'
import Steps from '../../src'
import { createIconRender } from '../icon-render'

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
    description: 'Hello World!',
  },
  {
    title: '待运行',
  },
]

const iconRender = createIconRender()

function onChange(val: number) {
  console.log('Change:', val)
  current.value = val
}
</script>

<template>
  <Steps :current="current" :icon-render="iconRender" :items="items" @change="onChange" />
</template>
