<script setup lang="ts">
import TreeSelect from '../src'
import './assets/index.less'

/** The nodes of `tree-node-children.vue`, without child elements. */
const treeData = [
  { key: '0-0', value: '0-0', title: 'a list is option only', showTitle: 'Node2' },
]
</script>

<template>
  <div :style="{ margin: '20px' }">
    <TreeSelect :style="{ width: '100%' }" tree-default-expand-all tree-node-label-prop="showTitle" :tree-data="treeData" />
  </div>
</template>
