<script setup lang="ts">
import TreeSelect, { TreeNode } from '../src'
import './assets/index.less'
</script>

<template>
  <div :style="{ margin: '20px' }">
    <TreeSelect :style="{ width: '100%' }" tree-default-expand-all tree-node-label-prop="showTitle">
      <TreeNode key="0-0" value="0-0" title="a list is option only" show-title="Node2" />
    </TreeSelect>
  </div>
</template>
