<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { shallowRef } from 'vue'
import Table from '../src'
import NameCell from './parts/NameCell.vue'

const data = shallowRef(Array.from({ length: 5 }, (_, i) => ({ key: i, name: `Name ${i}`, age: 20 + i, group: i < 2 ? 'A' : 'B' })))

const columns = [
  {
    title: 'Person',
    children: [
      // A component keeps its state while the rows move
      { title: 'Name', dataIndex: 'name', key: 'name', render: (_: any, record: any) => createNode(NameCell, () => ({ record })) },
      { title: 'Age', dataIndex: 'age', key: 'age', onHeaderCell: () => ({ style: { color: 'red' } }) },
    ],
  },
  {
    title: 'Group',
    dataIndex: 'group',
    key: 'group',
    onCell: (_: any, index = 0) => ({ rowSpan: [2, 0, 3, 0, 0][index] }),
  },
] as any[]

const onRow = (record: any) => ({ title: `Row of ${record.name}` })
const bodyCell = ({ column, text }: any) => column.key === 'age' ? `${text} years` : undefined

function move() {
  const [first, ...rest] = data.value
  data.value = [...rest, first!]
}
</script>

<template>
  <button type="button" @click="move">
    Move the first row to the end
  </button>
  <Table :columns="columns" :data="data" :on-row="onRow" :body-cell="bodyCell" />
</template>
