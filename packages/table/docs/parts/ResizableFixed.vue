<script setup lang="ts">
import type { ColumnsType } from '../../src'
import type { RecordType } from '../utils/resizable'
import createNode from '@v-c/util/dist/createNode'
import Table from '../../src'
import { data, useResizeLog } from '../utils/resizable'
import CellLink from './CellLink.vue'

const { log, onResizeColumn } = useResizeLog()
const columns: ColumnsType<RecordType> = [
  { title: 'Name', dataIndex: 'name', width: 150, fixed: 'start', resizable: true },
  { title: 'Age', dataIndex: 'age', width: 100, resizable: true },
  { title: 'Address', dataIndex: 'address', width: 300, resizable: true },
  { title: 'Email', dataIndex: 'email', width: 300, resizable: true },
  { title: 'Action', key: 'action', width: 100, fixed: 'end', render: () => createNode(CellLink, () => ({ text: 'Edit' })) },
]
</script>

<template>
  <div>
    <h3>Fixed columns + sticky header</h3>
    <Table
      :columns="columns"
      :data="data.slice(0, 8)"
      :scroll="{ x: 800, y: 200 }"
      sticky
      @resize-column="onResizeColumn"
    />
    <pre>{{ log.join('\n') }}</pre>
  </div>
</template>
