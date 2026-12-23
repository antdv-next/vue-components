<script setup lang="ts">
import Tree from '../src'
import './assets/index.less'
import './selectable.less'

const treeData = [
  {
    key: '0-0',
    title: 'root node',
    children: [
      {
        key: '0-0-0',
        title: 'parent 1 default value(true)',
        children: [
          { key: '0-0-0-0', title: 'inherit selectable' },
          { key: '0-0-0-1', title: 'set selectable is true', selectable: true },
        ],
      },
      {
        key: '0-0-1',
        title: 'parent 2 selectable is false',
        selectable: false,
        children: [
          { key: '0-0-1-0', title: 'inherit selectable=false', selectable: false },
          { key: '0-0-1-1', title: 'override selectable=true', selectable: true },
        ],
      },
      {
        key: '0-0-2',
        title: 'parent 3 disabled',
        disabled: true,
        children: [
          { key: '0-0-2-0', title: 'parent disabled + selectable=false', selectable: false },
          { key: '0-0-2-1', title: 'parent disabled + selectable=true', selectable: true },
        ],
      },
    ],
  },
]

const customStyleTreeData = [
  {
    key: '1-0',
    title: 'root node',
    children: [
      {
        key: '1-0-0',
        title: 'parent 1 default value(true)',
        children: [
          { key: '1-0-0-0', title: 'inherit selectable' },
          { key: '1-0-0-1', title: 'set selectable is true', selectable: true },
        ],
      },
      {
        key: '1-0-1',
        title: 'parent 2 selectable is false',
        selectable: false,
        children: [
          { key: '1-0-1-0', title: 'inherit selectable=false', selectable: false },
          { key: '1-0-1-1', title: 'override selectable=true', selectable: true },
        ],
      },
    ],
  },
]
</script>

<template>
  <div class="selectable-demo">
    <h2>selectable</h2>
    <p>some nodes are not selectable</p>
    <div>
      <Tree prefix-cls="vc-tree" default-expand-all show-line :tree-data="treeData" />
    </div>

    <p>custom style when unselectable</p>
    <div class="selectable-container">
      <Tree prefix-cls="vc-tree" default-expand-all show-line :tree-data="customStyleTreeData" />
    </div>
  </div>
</template>
