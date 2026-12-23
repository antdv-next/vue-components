<script setup lang="ts">
import type { StepsProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Steps from '../src'
import { createIconRender } from './icon-render'
import FontIcon from './parts/FontIcon.vue'

const items: StepsProps['items'] = [
  { title: '步骤1', icon: () => createNode(FontIcon, () => ({ type: 'cloud' })) },
  { title: '步骤2', icon: 'apple' },
  { title: '步骤1', icon: 'github' },
]

const iconRender = createIconRender()
</script>

<template>
  <Steps :current="1" :icon-render="iconRender" :items="items" />
</template>
