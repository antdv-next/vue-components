<script setup lang="ts">
import type { TreeRef } from '../src'
import type { Key } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Tree from '../src'
import OperationsLabel from './parts/OperationsLabel.vue'
import './assets/index.less'
import './basic.less'

const treeData = [
  {
    key: '0-0',
    title: 'parent 1',
    children: [
      { key: '0-0-0', title: 'parent 1-1', children: [{ key: '0-0-0-0', title: 'parent 1-1-0' }] },
      {
        key: '0-0-1',
        title: 'parent 1-2',
        children: [
          { key: '0-0-1-0', title: 'parent 1-2-0', disableCheckbox: true },
          { key: '0-0-1-1', title: 'parent 1-2-1' },
          { key: '0-0-1-2', title: 'parent 1-2-2' },
          { key: '0-0-1-3', title: 'parent 1-2-3' },
          { key: '0-0-1-4', title: 'parent 1-2-4' },
          { key: '0-0-1-5', title: 'parent 1-2-5' },
          { key: '0-0-1-6', title: 'parent 1-2-6' },
          { key: '0-0-1-7', title: 'parent 1-2-7' },
          { key: '0-0-1-8', title: 'parent 1-2-8' },
          { key: '0-0-1-9', title: 'parent 1-2-9' },
          { key: 1128, title: 1128 },
        ],
      },
    ],
  },
]

const keys: Key[] = ['0-0-0-0']

const selKey = ref<Key | null>(null)
const treeRef = ref<TreeRef>()

function onExpand(expandedKeys: Key[]) {
  console.log('onExpand', expandedKeys)
}

function onSelect(selectedKeys: Key[], info: any) {
  console.log('selected', selectedKeys, info)
  selKey.value = info.node.key
}

function onCheck(checkedKeys: any, info: any) {
  console.log('onCheck', checkedKeys, info)
}

function onActiveChange(key: Key | null) {
  console.log('Active:', key)
}

function onEdit(e: MouseEvent) {
  e.stopPropagation()
  setTimeout(() => {
    console.log('current key:', selKey.value)
  }, 0)
}

function onDelete(e: MouseEvent) {
  e.stopPropagation()
  window.confirm('sure to delete?')
}

function onScrollLast() {
  setTimeout(() => {
    console.log('scroll!!!')
    treeRef.value?.scrollTo({ key: '0-0-1-9' })
  }, 100)
}

const simpleTreeData = [
  {
    key: '0-0',
    title: 'parent 1',
    children: [
      {
        key: '0-0-0',
        title: () => createNode(OperationsLabel, () => ({ onEdit, onDelete })),
        children: [
          { key: '0-0-0-0', title: 'leaf', style: { background: 'rgba(255, 0, 0, 0.1)' } },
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
          { key: '0-0-2-0', title: 'parent 1-2-0', checkable: false },
          { key: '0-0-2-1', title: 'parent 1-2-1' },
        ],
      },
    ],
  },
]
</script>

<template>
  <div :style="{ margin: '0 20px' }">
    <h2>simple</h2>
    <input aria-label="good">
    <Tree
      prefix-cls="vc-tree"
      class-name="myCls"
      show-line
      checkable
      default-expand-all
      :default-expanded-keys="keys"
      :default-selected-keys="keys"
      :default-checked-keys="keys"
      :tree-data="simpleTreeData"
      @expand="onExpand"
      @select="onSelect"
      @check="onCheck"
      @active-change="onActiveChange"
    />

    <h2>Check on Click TreeNode</h2>
    <Tree
      prefix-cls="vc-tree"
      class-name="myCls"
      show-line
      checkable
      :selectable="false"
      default-expand-all
      :default-selected-keys="keys"
      :default-checked-keys="keys"
      :tree-data="treeData"
      @expand="onExpand"
      @select="onSelect"
      @check="onCheck"
    />

    <h2>Select</h2>
    <Tree
      ref="treeRef"
      prefix-cls="vc-tree"
      class-name="myCls"
      default-expand-all
      :tree-data="treeData"
      :height="150"
      :item-height="24"
      @select="onSelect"
    />

    <button type="button" @click="onScrollLast">
      Scroll Last
    </button>
  </div>
</template>
