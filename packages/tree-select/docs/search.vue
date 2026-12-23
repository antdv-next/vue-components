<script setup lang="ts">
import { ref } from 'vue'
import TreeSelect from '../src'
import { createNodes } from './parts/data'
import './assets/index.less'

const treeData = createNodes(3, 12)
const search = ref('')
</script>

<template>
  <p>Searched: {{ search }}</p>
  <TreeSelect
    multiple
    allow-clear
    placeholder="1884 nodes in a virtual list"
    style="width: 400px"
    :show-search="{ treeNodeFilterProp: 'title', autoClearSearchValue: false, onSearch: (text: string) => search = text }"
    :tree-data="treeData"
    max-tag-count="responsive"
  />
</template>
