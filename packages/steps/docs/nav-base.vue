<script setup lang="ts">
import type { StepsProps } from '../src'
import { ref } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'

const current = ref(0)

function onChange(next: number) {
  console.log('onChange:', next)
  current.value = next
}

const containerStyle = {
  border: '1px solid rgb(235, 237, 240)',
  marginBottom: 24,
}

const description = 'This is a description.'

const items: StepsProps['items'] = [
  {
    title: 'Step 1',
    status: 'finish',
    subTitle: '剩余 00:00:05 超长隐藏',
    description,
  },
  {
    title: 'Step 2',
    status: 'process',
    description,
  },
  {
    title: 'Step 3',
    status: 'wait',
    description,
    disabled: true,
  },
]

const shortItems: StepsProps['items'] = [
  {
    title: 'Step 1',
    status: 'finish',
    subTitle: '剩余 00:00:05 超长隐藏',
  },
  {
    title: 'Step 2',
    status: 'process',
  },
  {
    title: 'Step 3',
    status: 'wait',
  },
  {
    title: 'Step 3',
    status: 'wait',
  },
]

const iconRender = createIconRender()
</script>

<template>
  <div>
    <Steps
      class-name="vc-steps-navigation"
      :style="containerStyle"
      :current="current"
      :icon-render="iconRender"
      :items="items"
      @change="onChange"
    />
    <Steps
      class-name="vc-steps-navigation"
      :style="containerStyle"
      :current="current"
      :icon-render="iconRender"
      :items="shortItems"
      @change="onChange"
    />
  </div>
</template>
