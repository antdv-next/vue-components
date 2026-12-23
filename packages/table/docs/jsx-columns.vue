<script setup lang="ts">
import type { ColumnsType } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'

const data = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]

/** The columns of `jsx.vue`, without child elements. */
const columns: ColumnsType = [
  {
    title: 'Bazinga',
    children: [
      { key: 'a', title: 'title1', dataIndex: 'a', width: 100 },
      { key: 'b', title: 'title2', dataIndex: 'b', width: 100 },
    ],
  },
  { key: 'c', title: 'title3', dataIndex: 'c', width: 200 },
  {
    key: 'd',
    title: 'Operations',
    dataIndex: '',
    render: () => createNode(CellLink, () => ({ href: '#', text: 'Operations' })),
  },
]
</script>

<template>
  <div>
    <h2>JSX table</h2>
    <Table :data="data" :columns="columns" />
  </div>
</template>
