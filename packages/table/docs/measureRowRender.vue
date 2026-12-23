<script setup lang="ts">
import type { TableProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import SlotTarget from '@v-c/util/dist/SlotTarget'
import Table from '../src'
import HiddenFilterTitle from './parts/HiddenFilterTitle.vue'

const columns = [
  {
    title: () => createNode(HiddenFilterTitle),
    dataIndex: 'name',
    key: 'name',
    width: 100,
  },
  {
    title: 'Age',
    dataIndex: 'age',
    key: 'age',
    width: 80,
  },
]

const data = [
  { key: 1, name: 'John', age: 25 },
  { key: 2, name: 'Jane', age: 30 },
  { key: 3, name: 'Jime', age: 35 },
]

const measureRowRender: TableProps['measureRowRender'] = measureRow => createNode(
  SlotTarget,
  () => ({ style: { display: 'none' } }),
  { default: () => measureRow },
)
</script>

<template>
  <Table
    :columns="columns"
    :data="data"
    sticky
    :scroll="{ x: true }"
    :measure-row-render="measureRowRender"
  />
</template>
