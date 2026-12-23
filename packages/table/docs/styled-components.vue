<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import StyledRow from './parts/StyledRow.vue'

const columns = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  {
    title: 'Operations',
    dataIndex: '',
    key: 'd',
    render: () => createNode(CellLink, () => ({ href: '#', text: 'Operations' })),
  },
]

const data = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]

const components = {
  body: {
    row: StyledRow,
  },
}
</script>

<template>
  <div>
    <h2>Styled row</h2>
    <Table :columns="columns" :data="data" :components="components" />
  </div>
</template>
