<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Tree from '../src'
import { createNodes } from './parts/data'
import Title from './parts/Title.vue'

const treeData = createNodes(2, 3)
const match = ref('1')

const icon = (props: any) => props.selected ? '*' : '-'
const switcherIcon = (props: any) => props.isLeaf ? false : props.expanded ? 'v' : '>'
const titleRender = (data: any) => createNode(Title, () => ({ text: data.title }))
</script>

<template>
  <label>Bold when the key ends with <input v-model="match"></label>
  <Tree
    class-name="tree-contents"
    :tree-data="treeData"
    :default-expanded-keys="['node-1']"
    :icon="icon"
    :switcher-icon="switcherIcon"
    :title-render="titleRender"
    :filter-tree-node="(node: any) => !!match && node.key.endsWith(match)"
  />
</template>

<style>
.tree-contents .vc-tree-switcher,
.tree-contents .vc-tree-iconEle {
  background: none !important;
}

.tree-contents .filter-node .vc-tree-title {
  font-weight: bold;
}
</style>
