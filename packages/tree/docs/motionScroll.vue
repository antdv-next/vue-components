<script setup lang="ts">
import { ref } from 'vue'
import Tree from '../src'
import { createNodes } from './parts/data'
import { motion } from './parts/motion'

const treeData = createNodes(3, 6)
const enabled = ref(true)
const tree = ref<any>()
</script>

<template>
  <label><input v-model="enabled" type="checkbox"> Motion</label>
  <button type="button" @click="tree.scrollTo({ key: 'node-5', align: 'top', autoExpand: true })">
    Scroll to node-5 and expand it
  </button>
  <Tree
    ref="tree"
    :tree-data="treeData"
    :default-expanded-keys="['node-0']"
    :motion="enabled ? motion : undefined"
    :height="240"
    :item-height="24"
  />
</template>
