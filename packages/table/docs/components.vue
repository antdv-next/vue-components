<script setup lang="ts">
import Table from '../src'
import HeaderTable from './parts/HeaderTable.vue'

const data = Array.from({ length: 100 }, (_, i) => ({
  key: i,
  a: `a${i}`,
  b: `b${i}`,
  c: `c${i}`,
}))

const classNames = {
  body: {
    wrapper: 'test-body-wrapper',
    cell: 'test-body-cell',
    row: 'test-body-row',
  },
  header: {
    wrapper: 'test-header-wrapper',
    cell: 'test-header-cell',
    row: 'test-header-row',
  },
}

const columns = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
]
</script>

<template>
  <div>
    <Table
      :class-names="classNames"
      :components="{ header: { table: HeaderTable } }"
      sticky
      :columns="columns"
      :data="data"
    />
  </div>
</template>
