<script setup lang="ts">
import type { TreeSelectProps } from '../src'
import { ref, shallowRef, watch } from 'vue'
import TreeSelect, { SHOW_ALL, SHOW_CHILD, SHOW_PARENT } from '../src'
import { createNodes } from './parts/data'
import './assets/index.less'

const treeData = createNodes(3, 3)
const strategies = [SHOW_CHILD, SHOW_PARENT, SHOW_ALL]

const value = shallowRef<any[]>(['node-0-0'])
const strategy = ref<TreeSelectProps['showCheckedStrategy']>(SHOW_CHILD)
const strictly = ref(false)
const maxCount = ref<number>()

watch(strictly, () => value.value = [])
</script>

<template>
  <p>
    <label v-for="item in strategies" :key="item">
      <input v-model="strategy" type="radio" :value="item"> {{ item }}
    </label>
    <label><input v-model="strictly" type="checkbox"> Strictly</label>
    <label><input type="checkbox" @change="maxCount = maxCount ? undefined : 4"> At most 4</label>
  </p>
  <p>Value: {{ JSON.stringify(value) }}</p>
  <TreeSelect
    tree-checkable
    tree-default-expand-all
    allow-clear
    style="width: 400px"
    :max-count="maxCount"
    :value="value"
    :tree-data="treeData"
    :tree-check-strictly="strictly"
    :show-checked-strategy="strategy"
    @change="(next: any) => value = next"
  />
</template>
