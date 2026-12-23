<script setup lang="ts">
import type { ColumnsType } from '../../src'
import type { RecordType } from '../utils/resizable'
import Table from '../../src'
import { data, useResizeLog } from '../utils/resizable'

const { log, onResizeColumn } = useResizeLog()
const columns: ColumnsType<RecordType> = [
  { title: 'Name', dataIndex: 'name', width: 150, resizable: true },
  { title: 'Age', dataIndex: 'age', width: 80, resizable: true, minWidth: 60 },
  { title: 'Address', dataIndex: 'address', width: 200, resizable: true },
  { title: 'Email', dataIndex: 'email' },
]
</script>

<template>
  <div>
    <h3>Basic (uncontrolled)</h3>
    <Table :columns="columns" :data="data.slice(0, 5)" table-layout="fixed" @resize-column="onResizeColumn" />
    <pre>{{ log.join('\n') }}</pre>
  </div>
</template>
