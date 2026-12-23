<script setup lang="ts">
import type { DemoNode } from './parts/data'
import { shallowRef } from 'vue'
import Tree from '../src'
import { createNodes } from './parts/data'

const treeData = shallowRef(createNodes(3, 3))

/** Without the node of `key`, which goes to `take`. */
function remove(nodes: DemoNode[], key: string, take: (node: DemoNode) => void): DemoNode[] {
  return nodes.flatMap((node) => {
    if (node.key === key) {
      take(node)
      return []
    }
    return node.children ? { ...node, children: remove(node.children, key, take) } : node
  })
}

function insert(nodes: DemoNode[], key: string, added: DemoNode, position: number): DemoNode[] {
  return nodes.flatMap((node) => {
    if (node.key !== key)
      return node.children ? { ...node, children: insert(node.children, key, added, position) } : node
    if (position === 0)
      return { ...node, children: [added, ...(node.children || [])] }
    return position < 0 ? [added, node] : [node, added]
  })
}

function onDrop({ node, dragNode, dropPosition }: any) {
  let dragged!: DemoNode
  const rest = remove(treeData.value, dragNode.key, item => dragged = item)
  treeData.value = insert(rest, node.key, dragged, dropPosition - Number(node.pos.split('-').at(-1)))
}
</script>

<template>
  <Tree :draggable="{ icon: '::' }" default-expand-all :tree-data="treeData" @drop="onDrop" />
</template>
