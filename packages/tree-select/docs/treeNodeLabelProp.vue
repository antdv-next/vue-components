<script setup lang="ts">
import TreeSelect from '../src'
import './assets/index.less'

const treeData = [
  {
    title: 'a list is option only',
    showTitle: 'Node2',
    value: '0-1',
  },
]
</script>

<template>
  <div :style="{ margin: '20px' }">
    <TreeSelect
      :style="{ width: '100%' }"
      tree-default-expand-all
      :tree-data="treeData"
      tree-node-label-prop="showTitle"
    />
  </div>
</template>
