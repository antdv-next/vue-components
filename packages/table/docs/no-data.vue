<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import NoDataTitle from './parts/NoDataTitle.vue'

const columns = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100 },
  { id: '123', title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  {
    title: 'Operations',
    dataIndex: '',
    key: 'd',
    render: () => createNode(CellLink, () => ({ href: '#', text: 'Operations' })),
  },
]

const data: any[] = []
</script>

<template>
  <div>
    <Table :columns="columns" :data="data" />
    <br>
    <Table :columns="columns" :data="data" empty-text="customize!!" />
    <br>
    <Table :columns="columns" :data="data" :empty-text="() => createNode(NoDataTitle)" />
  </div>
</template>
