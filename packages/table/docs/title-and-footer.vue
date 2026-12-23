<script setup lang="ts">
import type { ColumnType } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import ItemCount from './parts/ItemCount.vue'
import ValueSummary from './parts/ValueSummary.vue'
import { useCheckbox } from './utils/useInput.ts'

interface RecordType {
  a: string
  b?: string
  c?: string
  d?: number
  value?: number
  value2?: number
  key: string
}

const data: RecordType[] = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]

data.forEach((item, index) => {
  item.value = index * 3 + 7
  item.value2 = index * 7 + 5
})

function useColumns(fixColumns: boolean): ColumnType<RecordType>[] {
  return [
    { title: 'title1', dataIndex: 'a', key: 'a', width: 100, fixed: fixColumns ? 'left' : undefined },
    { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
    { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
    { title: 'value', dataIndex: 'value' },
    { title: 'value2', dataIndex: 'value2' },
    {
      title: 'Operations',
      key: 'd',
      render: () => createNode(CellLink, () => ({ href: '#', text: 'Operations' })),
    },
  ]
}

const [fixColumns, onFixColumns] = useCheckbox(false)
</script>

<template>
  <div>
    <h2>title and footer</h2>
    <label><input type="checkbox" :checked="fixColumns" @change="onFixColumns">Fix Columns</label>
    <Table
      :columns="useColumns(fixColumns)"
      :data="data"
      :scroll="{ x: fixColumns ? 2000 : undefined }"
      :title="currentData => createNode(ItemCount, () => ({ label: 'Title', count: currentData.length }))"
      :footer="currentData => createNode(ItemCount, () => ({ label: 'Footer', count: currentData.length }))"
      :summary="currentData => createNode(ValueSummary, () => ({ data: currentData }))"
    />
  </div>
</template>
