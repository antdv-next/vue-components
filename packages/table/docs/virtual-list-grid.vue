<script setup lang="ts">
import type { TableProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import VirtualBody from './parts/VirtualBody.vue'

const columns = [
  { title: 'A', dataIndex: 'a', width: 150 },
  { title: 'B', dataIndex: 'b', width: 300 },
  { title: 'C', dataIndex: 'c', width: 200 },
  { title: 'D', dataIndex: 'd', width: 100 },
]

const data = Array.from({ length: 100000 }, (_, i) => ({
  key: i,
  a: `a${i}`,
  b: `b${i}`,
  c: `c${i}`,
  d: `d${i}`,
}))

const components: TableProps['components'] = {
  body: (rawData, info) => createNode(VirtualBody, () => ({
    columns,
    data: rawData,
    scrollbarSize: info.scrollbarSize,
    setBodyRef: info.ref,
    onScroll: info.onScroll,
    scrollX: true,
  })),
}
</script>

<template>
  <Table
    :style="{ width: '301px' }"
    table-layout="fixed"
    :columns="columns"
    :data="data"
    :scroll="{ y: 300, x: 300 }"
    :components="components"
  />
</template>
