<script setup lang="ts">
import type { TableProps } from '../src'
import { ref } from 'vue'
import Table from '../src'

interface RecordType {
  a?: string
  b?: string
  c?: string
}

const data = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]

const count = ref(0)

const columns: TableProps<RecordType>['columns'] = [
  {
    title: 'title',
    dataIndex: 'a',
    render: () => count.value,
  },
]
</script>

<template>
  <button @click="count += 1">
    Click {{ count }} times
  </button>
  <Table :columns="columns" :data="data" />
</template>
