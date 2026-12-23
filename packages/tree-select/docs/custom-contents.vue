<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { shallowRef } from 'vue'
import TreeSelect from '../src'
import { createNodes } from './parts/data'
import Label from './parts/Label.vue'
import './assets/index.less'

const rename = ({ title, value, children }: any): any => ({ name: title, id: value, items: children?.map(rename) })
const treeData = createNodes(2, 4).map(rename)
const fieldNames = { label: 'name', value: 'id', children: 'items' }
const value = shallowRef<any>(['node-1'])

const renderTitle = (node: any) => createNode(Label, () => ({ text: node?.name ?? '' }))
const renderSwitcher = ({ expanded, isLeaf }: any) => isLeaf ? null : expanded ? '-' : '+'
const renderIcon = ({ selected }: any) => selected ? '*' : ' '
</script>

<template>
  <TreeSelect
    multiple
    show-tree-icon
    style="width: 400px"
    prefix="Nodes"
    :value="value"
    :field-names="fieldNames"
    :tree-data="treeData"
    :tree-title-render="renderTitle"
    :tree-icon="renderIcon"
    :switcher-icon="renderSwitcher"
    @change="(next: any) => value = next"
  />
</template>
