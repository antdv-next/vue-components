<script setup lang="ts">
import type { CollapseProps } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import Collapse from '../src/index'
import KeyInput from './parts/KeyInput.vue'

const basicCollapseItems: CollapseProps['items'] = [
  {
    label: () => createNode(KeyInput),
    children: 'content',
  },
  {
    label: 'title 2',
    children: 'content 2',
    collapsible: 'disabled',
  },
  {
    label: 'title 3',
    children: 'content 3',
    onItemClick: console.log,
  },
]
</script>

<template>
  <Collapse :items="basicCollapseItems" />
</template>
