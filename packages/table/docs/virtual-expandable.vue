<script setup lang="ts">
import { ref } from 'vue'
import { VirtualTable } from '../src'

const columns = [
  { title: 'Index', dataIndex: 'index', key: 'index', width: 100, fixed: 'start' },
  {
    title: 'Merged',
    dataIndex: 'name',
    key: 'merged',
    width: 200,
    onCell: (_: any, index = 0) => ({ rowSpan: index % 4 === 0 ? 4 : 0 }),
  },
  { title: 'Name', dataIndex: 'name', key: 'name', width: 400 },
] as any[]
const data = Array.from({ length: 10000 }, (_, index) => ({ key: index, index, name: `Name ${index}` }))

const table = ref<any>()
const expandable = { expandedRowRender: (record: any) => `More about ${record.name}` }
</script>

<template>
  <button type="button" @click="table.scrollTo({ index: 5000, align: 'start' })">
    Scroll to row 5000
  </button>
  <VirtualTable
    ref="table"
    :columns="columns"
    :data="data"
    :scroll="{ x: 700, y: 300 }"
    :list-item-height="40"
    :expandable="expandable"
  />
</template>
