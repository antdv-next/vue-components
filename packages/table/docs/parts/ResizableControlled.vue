<script setup lang="ts">
import type { ColumnsType, ColumnType } from '../../src'
import type { RecordType } from '../utils/resizable'
import { ref } from 'vue'
import Table from '../../src'
import { data } from '../utils/resizable'

const defaultWidths: Record<string, number> = { name: 150, age: 80, address: 200, email: 200 }

const columns = ref<ColumnsType<RecordType>>([
  {
    title: 'Person',
    children: [
      { title: 'Name', dataIndex: 'name', width: 150, resizable: true },
      { title: 'Age', dataIndex: 'age', width: 80, resizable: true },
    ],
  },
  {
    title: 'Contact',
    children: [
      { title: 'Address', dataIndex: 'address', width: 200, resizable: true },
      { title: 'Email', dataIndex: 'email', width: 200, resizable: true },
    ],
  },
])

function onResizeColumn(width: number, column: ColumnType<RecordType>) {
  columns.value = columns.value.map(group => ({
    ...group,
    children: (group as any).children.map((child: ColumnType<RecordType>) =>
      child.dataIndex === column.dataIndex ? { ...child, width } : child),
  }))
}

function resetWidths() {
  columns.value = columns.value.map(group => ({
    ...group,
    children: (group as any).children.map((child: ColumnType<RecordType>) =>
      ({ ...child, width: defaultWidths[child.dataIndex as string] })),
  }))
}
</script>

<template>
  <div>
    <h3>Grouped headers (controlled)</h3>
    <Table
      :columns="columns"
      :data="data.slice(0, 5)"
      table-layout="fixed"
      @resize-column="onResizeColumn"
    />
    <button @click="resetWidths">
      Reset widths
    </button>
  </div>
</template>
