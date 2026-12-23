<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import TreeSelect from '../src'
import TextSpan from './parts/TextSpan.vue'
import './assets/index.less'

const treeData = [
  {
    myLabel: 'Parent',
    myValue: 'parent',
    myChildren: [
      {
        myLabel: 'Sub 1',
        myValue: 'sub_1',
      },
      {
        myLabel: 'Sub 2',
        myValue: 'sub_2',
      },
    ],
  },
]

const fieldNames = {
  label: 'myLabel',
  value: 'myValue',
  children: 'myChildren',
} as const

const treeTitleRender = (node: any) => createNode(TextSpan, () => ({ text: node.myLabel }))
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>basic</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      tree-default-expand-all
      :tree-data="treeData"
      :field-names="fieldNames"
    />

    <h2>title render</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      tree-default-expand-all
      :tree-title-render="treeTitleRender"
      :tree-data="treeData"
      :field-names="fieldNames"
    />
  </div>
</template>
