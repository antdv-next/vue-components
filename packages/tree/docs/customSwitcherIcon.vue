<script setup lang="ts">
import type { TreeNodeProps } from '../src'
import type { Key } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import Tree from '../src'
import ArrowIcon from './parts/ArrowIcon.vue'
import './assets/index.less'

const keys: Key[] = ['0-0-0-0']

const treeData = [
  {
    key: '0-0',
    title: 'parent 1',
    children: [
      {
        key: '0-0-0',
        title: 'leaf',
        children: [
          { key: '0-0-0-0', title: 'leaf' },
          { key: '0-0-0-1', title: 'leaf' },
        ],
      },
      {
        key: '0-0-1',
        title: 'parent 1-1',
        children: [
          { key: '0-0-1-0', title: 'parent 1-1-0', disableCheckbox: true },
          { key: '0-0-1-1', title: 'parent 1-1-1' },
        ],
      },
      {
        key: '0-0-2',
        title: 'parent 1-2',
        disabled: true,
        children: [
          { key: '0-0-2-0', title: 'parent 1-2-0', disabled: true },
          { key: '0-0-2-1', title: 'parent 1-2-1' },
        ],
      },
      {
        key: '0-0-3',
        title: 'parent 1-3',
        children: [
          { key: '0-0-3-0', title: 'parent 1-3-0' },
          { key: '0-0-3-1', title: 'parent 1-3-1' },
        ],
      },
    ],
  },
]

function switcherIcon(obj: TreeNodeProps) {
  if (String(obj.data?.key || '').startsWith('0-0-3')) {
    return false
  }
  return createNode(ArrowIcon, () => ({
    style: { cursor: 'pointer', backgroundColor: 'white' },
    svgStyle: { transform: `rotate(${obj.isLeaf ? 270 : obj.expanded ? 90 : 0}deg)` },
  }))
}
</script>

<template>
  <div :style="{ margin: '0 20px' }">
    <h2>custom switch icon</h2>
    <Tree
      prefix-cls="vc-tree"
      show-line
      checkable
      default-expand-all
      :default-expanded-keys="keys"
      :default-selected-keys="keys"
      :default-checked-keys="keys"
      :switcher-icon="switcherIcon"
      :tree-data="treeData"
    />
  </div>
</template>
