<script setup lang="ts">
import type { ColumnsType } from '../../src'
import type { RecordType } from '../utils/resizable'
import { VirtualTable } from '../../src'
import { data, useResizeLog } from '../utils/resizable'

const { log, onResizeColumn } = useResizeLog()
const columns: ColumnsType<RecordType> = [
  { title: 'Name', dataIndex: 'name', width: 150, fixed: 'start', resizable: true },
  { title: 'Age', dataIndex: 'age', width: 100, resizable: true },
  { title: 'Address', dataIndex: 'address', width: 300, resizable: true },
  { title: 'Email', dataIndex: 'email', width: 300, resizable: true },
]
</script>

<template>
  <div>
    <h3>VirtualTable</h3>
    <VirtualTable
      :columns="columns"
      :data="data"
      :scroll="{ x: 900, y: 240 }"
      :list-item-height="32"
      @resize-column="onResizeColumn"
    />
    <pre>{{ log.join('\n') }}</pre>
  </div>
</template>
