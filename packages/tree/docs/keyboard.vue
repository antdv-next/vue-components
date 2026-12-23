<script setup lang="ts">
import { ref } from 'vue'
import Tree from '../src'
import { createNodes } from './parts/data'

const treeData = createNodes(3, 20)
const activeKey = ref<any>()
</script>

<template>
  <p>Use the arrow keys. Active: {{ activeKey }}</p>
  <Tree
    checkable
    default-expand-all
    :tree-data="treeData"
    :height="300"
    :item-height="24"
    @active-change="(key: any) => activeKey = key"
  />
</template>
