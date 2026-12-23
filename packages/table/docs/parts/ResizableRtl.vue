<script setup lang="ts">
import type { ColumnsType } from '../../src'
import type { RecordType } from '../utils/resizable'
import Table from '../../src'
import { data } from '../utils/resizable'

const columns: ColumnsType<RecordType> = [
  { title: 'Name', dataIndex: 'name', width: 150, resizable: true },
  { title: 'Age', dataIndex: 'age', width: 80, resizable: true },
  { title: 'Address', dataIndex: 'address', resizable: true },
]
</script>

<template>
  <div>
    <h3>RTL</h3>
    <div dir="rtl">
      <Table :columns="columns" :data="data.slice(0, 5)" direction="rtl" table-layout="fixed" />
    </div>
  </div>
</template>
