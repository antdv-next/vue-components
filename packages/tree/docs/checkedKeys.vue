<script setup lang="ts">
import { shallowRef } from 'vue'
import Tree from '../src'
import { createNodes } from './parts/data'

const treeData = createNodes(3, 3)
treeData[1].title = 'disabled'
Object.assign(treeData[1], { disabled: true })

const checkedKeys = shallowRef<any>(['node-0-0'])
const selectedKeys = shallowRef<any>([])
</script>

<template>
  <p>Checked: {{ checkedKeys.join(', ') }}</p>
  <p>Selected: {{ selectedKeys.join(', ') }}</p>
  <Tree
    checkable
    show-line
    :tree-data="treeData"
    :default-expanded-keys="['node-0-0']"
    :checked-keys="checkedKeys"
    :selected-keys="selectedKeys"
    @check="(keys: any) => checkedKeys = keys"
    @select="(keys: any) => selectedKeys = keys"
  />
</template>
