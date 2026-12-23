<script setup lang="ts">
import type { DemoNode } from './parts/data'
import { shallowRef } from 'vue'
import Tree from '../src'

const treeData = shallowRef<DemoNode[]>([
  { key: 'a', title: 'Expand to load' },
  { key: 'b', title: 'Expand to load' },
  { key: 'c', title: 'Leaf', isLeaf: true },
])

function addChildren(nodes: DemoNode[], key: string): DemoNode[] {
  return nodes.map((node) => {
    if (node.key === key) {
      const children = [1, 2].map(i => ({ key: `${key}-${i}`, title: `Loaded ${key}-${i}`, isLeaf: i === 2 }))
      return { ...node, children }
    }
    return node.children ? { ...node, children: addChildren(node.children, key) } : node
  })
}

async function loadData({ key }: any) {
  await new Promise(resolve => setTimeout(resolve, 500))
  treeData.value = addChildren(treeData.value, key)
}
</script>

<template>
  <Tree :tree-data="treeData" :load-data="loadData" />
</template>
