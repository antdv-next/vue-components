<script setup lang="ts">
import type { TreeNodeProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Tree from '../src'
import Icon from './parts/Icon.vue'
import './assets/index.less'
import './icon.less'

const icon = (props: TreeNodeProps) => createNode(Icon, () => ({ selected: props.selected }))

const elementTreeData = [
  {
    key: '0-0',
    icon: () => createNode(Icon),
    title: 'Parent',
    children: [{ key: '0-0-0', icon: () => createNode(Icon, () => ({ class: 'sub-icon' })), title: 'Child' }],
  },
]

const componentTreeData = [
  { key: '0-1', icon, title: 'Parent', children: [{ key: '0-1-0', icon, title: 'Child' }] },
]

const treeData = [
  { key: '0-2', title: 'Parent', children: [{ key: '0-2-0', title: 'Child' }] },
]
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <h2>Customize icon with element</h2>
    <Tree prefix-cls="vc-tree" default-expand-all :tree-data="elementTreeData" />

    <h2>Customize icon with component</h2>
    <Tree prefix-cls="vc-tree" default-expand-all :tree-data="componentTreeData" />

    <h2>Customize icon with Tree prop</h2>
    <Tree prefix-cls="vc-tree" default-expand-all :icon="icon" :tree-data="treeData" />
  </div>
</template>
