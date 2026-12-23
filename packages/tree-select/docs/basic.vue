<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import TreeSelect, { SHOW_PARENT } from '../src'
import Placeholder from './parts/Placeholder.vue'
import { gData } from './utils/dataUtil'
import './assets/index.less'

function isLeaf(value: string | undefined) {
  if (!value) {
    return false
  }
  let queues: any[] = [...gData]
  while (queues.length) {
    // BFS
    const item = queues.shift()
    if (item.value === value) {
      return !item.children
    }
    if (item.children) {
      queues = queues.concat(item.children)
    }
  }
  return false
}

function findPath(value: string, data: any[]) {
  const sel: any[] = []
  function loop(selected: string, children: any[]) {
    for (let i = 0; i < children.length; i += 1) {
      const item = children[i]
      if (selected === item.value) {
        sel.push(item)
        return
      }
      if (item.children) {
        loop(selected, item.children)
        if (sel.length) {
          sel.push(item)
          return
        }
      }
    }
  }
  loop(value, data)
  return sel
}

const tsOpen = ref(false)
const searchValue = ref('0-0-0-label')
const value = ref<string | undefined>('0-0-0-value')

const lv = ref<any>({ value: '0-0-0-value', label: 'spe label' })

const multipleValue = ref<string[]>([])
const checkedValue = ref<string[]>(['0-0-0-value'])

const simpleValue = ref<string | undefined>('test111')
const simpleTreeData = ref<any[]>([
  { id: 1, pId: 0, label: 'test1', value: 'test1', key: 'test1' },
  { id: 121, pId: 0, label: 'test2', value: 'test2', key: 'test2' },
  { id: 11, pId: 1, label: 'test11', value: 'test11', key: 'test11' },
  { id: 12, pId: 1, label: 'test12', value: 'test12', key: 'test12' },
  { id: 111, pId: 11, label: 'test111', value: 'test111', key: 'test111' },
])

const treeDataSimpleMode = {
  id: 'id',
  rootPId: 0,
} as const

function onSearch(val: string, ...args: any[]) {
  console.log('Do Search:', val, ...args)
  searchValue.value = val
}

function onChange(val: any, ...rest: any[]) {
  console.log('onChange', val, ...rest)
  value.value = val
}

function onChangeChildren(val: any, ...args: any[]) {
  const preValue = value.value
  console.log('onChangeChildren', val, ...args)

  if (!val) {
    value.value = undefined
    return
  }

  value.value = isLeaf(val) ? val : preValue
}

function onChangeLV(next: any, ...args: any[]) {
  console.log('labelInValue', next, ...args)
  if (!next) {
    lv.value = undefined
    return
  }
  const path = findPath(next.value, gData)
    .map(i => i.label)
    .reverse()
    .join(' > ')
  lv.value = { value: next.value, label: path }
}

const renderPlaceholder = () => createNode(Placeholder)

function onPopupVisibleChange(open: boolean) {
  console.log('single onPopupVisibleChange', open)
  tsOpen.value = open
}

function onPopupScroll(evt: Event) {
  console.log('onPopupScroll:', evt.target)
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>single select (controlled open + search)</h2>
    <TreeSelect
      transition-name="vc-tree-select-dropdown-slide-up"
      choice-transition-name="vc-tree-select-selection__choice-zoom"
      :style="{ width: '300px' }"
      :placeholder="renderPlaceholder"
      show-search
      allow-clear
      tree-line
      :search-value="searchValue"
      :value="value"
      :tree-data="gData"
      tree-node-filter-prop="label"
      :filter-tree-node="false"
      :open="tsOpen"
      @search="onSearch"
      @change="onChange"
      @popup-visible-change="onPopupVisibleChange"
      @popup-scroll="onPopupScroll"
    />

    <h2>single select (just select children)</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      transition-name="vc-tree-select-dropdown-slide-up"
      choice-transition-name="vc-tree-select-selection__choice-zoom"
      :placeholder="renderPlaceholder"
      show-search
      allow-clear
      tree-line
      :value="value"
      :tree-data="gData"
      tree-node-filter-prop="label"
      :filter-tree-node="false"
      @change="onChangeChildren"
    />

    <h2>multiple select</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      transition-name="vc-tree-select-dropdown-slide-up"
      choice-transition-name="vc-tree-select-selection__choice-zoom"
      multiple
      :value="multipleValue"
      :tree-data="gData"
      tree-node-filter-prop="label"
      allow-clear
      @change="(val) => multipleValue = val"
    />

    <h2>check select</h2>
    <TreeSelect
      open
      allow-clear
      :style="{ width: '300px' }"
      class-name="check-select"
      transition-name="vc-tree-select-dropdown-slide-up"
      choice-transition-name="vc-tree-select-selection__choice-zoom"
      :placeholder="renderPlaceholder"
      tree-line
      :popup-align="{
        overflow: { adjustY: 0, adjustX: 0 },
        offset: [0, 2],
      }"
      :max-tag-text-length="10"
      :value="checkedValue"
      :tree-data="gData"
      tree-node-filter-prop="label"
      tree-checkable
      max-tag-count="responsive"
      :show-checked-strategy="SHOW_PARENT"
      @change="(val) => checkedValue = val"
    />

    <h2>labelInValue</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      :placeholder="renderPlaceholder"
      show-search
      allow-clear
      tree-line
      label-in-value
      :value="lv"
      :tree-data="gData"
      tree-node-filter-prop="label"
      :filter-tree-node="false"
      @change="onChangeLV"
    />

    <h2>treeDataSimpleMode</h2>
    <TreeSelect
      :style="{ width: '300px' }"
      :placeholder="renderPlaceholder"
      show-search
      allow-clear
      tree-line
      :value="simpleValue"
      :tree-data="simpleTreeData"
      tree-default-expand-all
      tree-node-filter-prop="label"
      :tree-data-simple-mode="treeDataSimpleMode"
      @change="(val) => simpleValue = val"
    />
  </div>
</template>
