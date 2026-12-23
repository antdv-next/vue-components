<script setup lang="ts">
import { provide, reactive, shallowRef } from 'vue'
import TreeSelect from '../../src'

defineProps<{ show: boolean, options?: Record<string, any> }>()

provide('unit', 'px')

const value = shallowRef<any[]>(['a1'])
const treeData = reactive<any[]>([
  { title: 'A', value: 'a', children: [{ title: 'A1', value: 'a1' }, { title: 'A2', value: 'a2' }] },
  { title: 'B', value: 'b' },
])
const select = shallowRef()
defineExpose({ select, value, treeData })
</script>

<template>
  <TreeSelect
    v-if="show"
    ref="select"
    tree-checkable
    tree-default-expand-all
    allow-clear
    :virtual="false"
    :value="value"
    :tree-data="treeData"
    v-bind="options"
    @change="value = $event"
  />
</template>
