<script setup lang="ts">
import type { DataNode } from '../src/interface'
import { shallowRef } from 'vue'
import TreeSelect from '../src'
import './assets/index.less'

const list = shallowRef<DataNode[]>([
  { id: 1, pId: 0, value: '1', title: 'Expand to load' },
  { id: 2, pId: 0, value: '2', title: 'Expand to load' },
  { id: 3, pId: 0, value: '3', title: 'Leaf', isLeaf: true },
])

function loadData({ id }: any) {
  return new Promise<void>((resolve) => {
    setTimeout(() => {
      list.value = [...list.value, ...[1, 2].map((index) => {
        const child = id * 10 + index
        return { id: child, pId: id, value: String(child), title: `Child ${child}`, isLeaf: child > 100 }
      })]
      resolve()
    }, 300)
  })
}
</script>

<template>
  <TreeSelect
    tree-data-simple-mode
    style="width: 300px"
    :tree-data="list"
    :load-data="loadData"
  />
</template>
