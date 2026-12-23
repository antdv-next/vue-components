<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellSpan from './parts/CellSpan.vue'
import RerenderText from './parts/RerenderText.vue'

const dataSource = Array.from({ length: 100 }, (_, index) => ({ index, key: index }))

const columns = [
  {
    title: 'Grouped by 10',
    onCell: (_record: any, index = 0) => ({ rowSpan: index % 10 === 0 ? 10 : 0 }),
    render: (_: any, record: { index: number }) => createNode(CellSpan, () => ({ text: `${record.index}-${record.index + 10}` })),
  },
  {
    title: 'one',
    render: (_: any, record: { index: number }) => createNode(RerenderText, () => ({ count: 'one', data: record })),
  },
  {
    title: 'two',
    render: (_: any, record: { index: number }) => createNode(RerenderText, () => ({ count: 'two', data: record })),
  },
  {
    title: 'three',
    render: (_: any, record: { index: number }) => createNode(RerenderText, () => ({ count: 'three', data: record })),
  },
  {
    title: 'four',
    render: (_: any, record: { index: number }) => createNode(RerenderText, () => ({ count: 'four', data: record })),
  },
]
</script>

<template>
  <Table table-layout="fixed" :data="dataSource" :columns="columns" />
</template>
