<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import TreeSelect from '../src'
import LeafTitle from './parts/LeafTitle.vue'
import './assets/index.less'

const leafTitle = () => createNode(LeafTitle, () => ({ text: 'leaf3' }))

const treeData = [
  {
    value: 'parent 1',
    title: 'parent 1',
    children: [
      {
        value: 'parent 1-0 sdfsdfsdsdfsd',
        title: 'parent 1-0 sdfsdfsd',
        children: [
          { value: 'leaf1  sdfsdf', title: 'leaf1' },
          { value: 'leaf2 sdfsdfsdf', title: 'leaf2' },
        ],
      },
      {
        value: 'parent 1-1 sdfsdfsdf',
        title: 'parent 1-1 sdfsdfsd',
        children: [{ value: 'leaf3-1', title: leafTitle }],
      },
      {
        value: 'parent 1-2 sdfsdfsdf',
        title: 'parent 1-2 sdfsdfsd',
        children: [{ value: 'leaf3-2', title: leafTitle }],
      },
      {
        value: 'parent 1-3 sdfsdfsdf',
        title: 'parent 1-3 sdfsdfsd',
        children: [{ value: 'leaf3-3', title: leafTitle }],
      },
      {
        value: 'parent 1-4 sdfsdfsdf',
        title: 'parent 1-4 sdfsdfsd',
        children: [{ value: 'leaf3-4', title: leafTitle }],
      },
      {
        value: 'parent 1-5 2sdfsdfsdf',
        title: 'parent 1-5 sdfsdfsd',
        children: [{ value: 'leaf3-5', title: leafTitle }],
      },
    ],
  },
]
</script>

<template>
  <div :style="{ margin: '20px' }">
    <TreeSelect
      :style="{ width: '120px' }"
      :popup-match-select-width="false"
      tree-default-expand-all
      :tree-data="treeData"
    />
  </div>
</template>
