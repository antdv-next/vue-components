<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import DraggableRow from './parts/DraggableRow.vue'

interface RecordType {
  a?: string
  b?: string
  c?: string
  d?: number
  key: string
}

const columns = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  {
    title: 'Operations',
    dataIndex: '',
    key: 'd',
    render: () => createNode(CellLink, () => ({ href: '#', text: 'Operations' })),
  },
]

const data = ref<RecordType[]>([
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
])

const components = {
  body: {
    row: DraggableRow,
  },
}

function moveRow(dragIndex: number, hoverIndex: number) {
  if (dragIndex === hoverIndex) {
    return
  }
  const next = data.value.slice()
  const [item] = next.splice(dragIndex, 1)
  next.splice(hoverIndex, 0, item!)
  data.value = next
}

function onRow(_record: RecordType, index?: number): Record<string, any> {
  return { index, moveRow }
}
</script>

<template>
  <div>
    <h2>Row drag and drop</h2>
    <Table
      :columns="columns"
      :data="data"
      :components="components"
      :on-row="onRow"
    />
  </div>
</template>
