<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import TreeSelect, { SHOW_PARENT } from '../src'
import Placeholder from './parts/Placeholder.vue'
import { gData } from './utils/dataUtil'
import './assets/index.less'

const value = ref<string[]>(['0-0-0-value'])

const simpleValue = ref<string[]>(['a12'])
const simpleTreeData = ref<any[]>([
  { id: 1, pId: 0, label: 'a', value: 'a', key: 'a' },
  { id: 11, pId: 1, label: 'a12', value: 'a12', key: 'a12', disabled: true },
  { id: 111, pId: 11, label: 'a00', value: 'a00', key: 'a00', selectable: false },
  { id: 2, pId: 0, label: 'b', value: 'b', key: 'b' },
  { id: 20, pId: 2, label: 'b10', value: 'b10', key: 'b10' },
  { id: 21, pId: 2, label: 'b1', value: 'b1', key: 'b1' },
  { id: 22, pId: 2, label: 'b12', value: 'b12', key: 'b12' },
])

const treeDataSimpleMode = {
  id: 'id',
  rootPId: 0,
} as const

function onDataChange() {
  const data = simpleTreeData.value.slice()
  data.forEach((i) => {
    if (i.id === 11) {
      delete i.disabled
    }
    if (i.id === 20) {
      i.disabled = true
    }
  })
  simpleTreeData.value = data
}

const renderPlaceholder = () => createNode(Placeholder)
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>check select</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      :placeholder="renderPlaceholder"
      tree-line
      :max-tag-text-length="10"
      :value="value"
      :tree-data="gData"
      tree-node-filter-prop="label"
      tree-checkable
      @change="(val) => value = val"
    />

    <h2>use treeDataSimpleMode</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      :popup-style="{ maxHeight: '200px', overflow: 'auto' }"
      :placeholder="renderPlaceholder"
      tree-line
      :max-tag-text-length="10"
      :input-value="null as any"
      :value="simpleValue"
      :tree-data="simpleTreeData"
      tree-default-expand-all
      tree-node-filter-prop="label"
      :tree-data-simple-mode="treeDataSimpleMode"
      tree-checkable
      :show-checked-strategy="SHOW_PARENT"
      @change="(val) => simpleValue = val"
    />
    <button type="button" :style="{ marginTop: '10px' }" @click="onDataChange">
      change data
    </button>
  </div>
</template>
