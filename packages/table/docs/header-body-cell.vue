<script setup lang="ts">
import type { TableProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellSpan from './parts/CellSpan.vue'

interface RecordType {
  key: string
  name: string
  age: number
  note: string
}

const data: RecordType[] = [
  { key: '1', name: 'Alice', age: 28, note: 'alpha' },
  { key: '2', name: 'Bob', age: 34, note: 'beta' },
]

const columns: TableProps<RecordType>['columns'] = [
  {
    title: 'Name',
    dataIndex: 'name',
    render: value => `render:${value}`,
  },
  {
    title: 'Age',
    dataIndex: 'age',
    render: value => `render:${value}`,
  },
  {
    title: 'Note',
    dataIndex: 'note',
  },
]

const headerCell: TableProps<RecordType>['headerCell'] = ({ column, index, text }) => {
  if (column.dataIndex === 'name') {
    return [createNode(CellSpan, () => ({ style: { color: '#0b6', fontWeight: 600 }, text: `H${index}:${text}` }))]
  }
  if (column.dataIndex === 'age') {
    return []
  }
  return undefined
}

const bodyCell: TableProps<RecordType>['bodyCell'] = ({ column, index, text, record }) => {
  if (column.dataIndex === 'name') {
    return [createNode(CellSpan, () => ({ style: { color: '#036', textDecoration: 'underline' }, text: `B${index}:${text}` }))]
  }
  if (column.dataIndex === 'age' && record.name === 'Bob') {
    return []
  }
  return undefined
}
</script>

<template>
  <Table
    :columns="columns"
    :data="data"
    :header-cell="headerCell"
    :body-cell="bodyCell"
  />
</template>
