<script setup lang="ts">
import type { Key } from '@v-c/util/dist/type'
import { ref } from 'vue'
import TreeSelect from '../src'
import { generateTreeNodes, getNewTreeData } from './utils/dataUtil'
import './assets/index.less'

function getTreeData() {
  return [
    { label: 'pNode 01', value: '0-0', key: '0-0' },
    { label: 'pNode 02', value: '0-1', key: '0-1' },
    { label: 'pNode 03', value: '0-2', key: '0-2', isLeaf: true },
  ]
}

const treeData = ref<any[]>(getTreeData())
const value = ref<any>({ value: '0-0-0-value', label: '0-0-0-label' })
const loadedKeys = ref<Key[]>([])

function loadData(treeNode: any) {
  console.log('trigger load:', treeNode)
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      const next = treeData.value.slice()
      const curKey = String(treeNode.key)
      getNewTreeData(next, curKey, generateTreeNodes({ key: curKey }), 2)
      treeData.value = next
      resolve()
    }, 500)
  })
}

function onTreeLoad(nextLoadedKeys: Key[]) {
  loadedKeys.value = nextLoadedKeys
}

function onResetTree() {
  treeData.value = getTreeData()
}

function onResetLoadedKeys() {
  loadedKeys.value = []
}
</script>

<template>
  <div :style="{ padding: '10px 30px' }">
    <h2>dynamic render</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      :tree-data="treeData"
      label-in-value
      :value="value"
      :load-data="loadData"
      @change="(val) => value = val"
    />

    <h2>Controlled</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      :tree-data="treeData"
      label-in-value
      show-search
      :value="value"
      :tree-loaded-keys="loadedKeys"
      :load-data="loadData"
      @change="(val) => value = val"
      @tree-load="onTreeLoad"
    />

    <button type="button" :style="{ marginTop: '10px' }" @click="onResetTree">
      Reset Tree
    </button>
    <button type="button" :style="{ marginLeft: '10px', marginTop: '10px' }" @click="onResetLoadedKeys">
      Reset LoadedKeys
    </button>
  </div>
</template>
