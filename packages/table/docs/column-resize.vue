<script setup lang="ts">
import type { ColumnType } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import ResizableTitle from './parts/ResizableTitle.vue'

interface RecordType {
  a: string
  b?: string
  c?: string
  d?: number
  key: string
}

const columns = ref<ColumnType<RecordType>[]>([
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  {
    title: 'Operations',
    dataIndex: '',
    key: 'd',
    render() {
      return createNode(CellLink, () => ({ href: '#', text: 'Operations' }))
    },
  },
])

const data: RecordType[] = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]

function handleResize(index: number) {
  return (width: number) => {
    const nextColumns = columns.value.slice()
    nextColumns[index] = {
      ...nextColumns[index],
      width,
    }
    columns.value = nextColumns
  }
}

const components = {
  header: {
    cell: ResizableTitle,
  },
}

const mergedColumns = computed(() =>
  columns.value.map((col, index) => ({
    ...col,
    onHeaderCell: (column: ColumnType<RecordType>) => ({
      width: column.width,
      onResize: handleResize(index),
    }),
  })))
</script>

<template>
  <div>
    <h2>Column resize</h2>
    <Table :components="components" :columns="mergedColumns" :data="data" />
  </div>
</template>
