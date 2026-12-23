<script setup lang="ts">
import type { Key } from '../src/interface'
import type { DemoDataNode } from './utils/dataUtil'
import { reactive } from 'vue'
import Tree from '../src'
import { gData, getRadioSelectKeys } from './utils/dataUtil'
import './assets/index.less'

const state = reactive({
  expandedKeys: ['0-0-0-key'] as Key[],
  autoExpandParent: true,
  checkedKeys: ['0-0-0-key'] as Key[],
  checkStrictlyKeys: { checked: ['0-0-1-key'] as Key[], halfChecked: [] as Key[] },
  selectedKeys: [] as Key[],
})

function onExpand(expandedKeys: Key[]) {
  console.log('onExpand', expandedKeys)
  state.expandedKeys = expandedKeys
  state.autoExpandParent = false
}

function onCheck(checkedKeys: any) {
  state.checkedKeys = checkedKeys
}

function onCheckStrictly(checkedKeys: any) {
  const cks = {
    checked: checkedKeys.checked || checkedKeys,
    halfChecked: [`0-0-${Math.floor(Math.random() * 3)}-key`] as Key[],
  }
  state.checkStrictlyKeys = cks
}

function onSelect(selectedKeys: Key[], info: any) {
  console.log('onSelect', selectedKeys, info)
  state.selectedKeys = selectedKeys
}

function onRbSelect(selectedKeys: Key[], info: any) {
  let newSelectedKeys = selectedKeys
  if (info.selected) {
    newSelectedKeys = getRadioSelectKeys(gData, selectedKeys as string[], info.node.key)
  }
  state.selectedKeys = newSelectedKeys
}

function triggerChecked() {
  state.checkedKeys = [`0-0-${Math.floor(Math.random() * 3)}-key`]
}

function loop(data: DemoDataNode[]): DemoDataNode[] {
  return data.map(({ key, title, children }) => children
    ? { key, title, disableCheckbox: key === '0-0-0-key', children: loop(children) }
    : { key, title })
}
const treeData = loop(gData)
</script>

<template>
  <div :style="{ padding: '0 20px' }">
    <h2>controlled</h2>
    <Tree
      prefix-cls="vc-tree"
      checkable
      :expanded-keys="state.expandedKeys"
      :auto-expand-parent="state.autoExpandParent"
      :checked-keys="state.checkedKeys"
      :selected-keys="state.selectedKeys"
      :tree-data="treeData"
      @expand="onExpand"
      @check="onCheck"
      @select="onSelect"
    />
    <button type="button" @click="triggerChecked">
      trigger checked
    </button>

    <h2>checkStrictly</h2>
    <Tree
      prefix-cls="vc-tree"
      checkable
      default-expand-all
      :expanded-keys="state.expandedKeys"
      :checked-keys="state.checkStrictlyKeys"
      check-strictly
      :tree-data="treeData"
      @expand="onExpand"
      @check="onCheckStrictly"
    />

    <h2>radio behavior select (same level)</h2>
    <Tree
      prefix-cls="vc-tree"
      multiple
      default-expand-all
      :selected-keys="getRadioSelectKeys(gData, state.selectedKeys as string[])"
      :tree-data="treeData"
      @select="onRbSelect"
    />
  </div>
</template>
