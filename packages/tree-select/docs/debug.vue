<script setup lang="ts">
import TreeSelect from '../src'
import './assets/index.less'

const treeData = [
  { key: '0', value: '0', title: 'label0' },
  { key: '1', value: '1', title: 'label1' },
]
</script>

<template>
  <div :style="{ margin: '20px' }">
    <TreeSelect
      :tree-data="treeData"
      :field-names="{ value: 'value', label: 'title' }"
      label-in-value
      :max-tag-count="1"
      :default-value="{
        value: '0',
        label: '2333',
      }"
    />
  </div>
</template>
