<script setup lang="ts">
import type { TableProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table from '../src'
import AnimationBody from './parts/AnimationBody.vue'
import CellLink from './parts/CellLink.vue'
import './animation.less'

interface RecordType {
  a: string
  b?: string
  c?: string
  key: string | number
}

const data = ref<RecordType[]>([
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', key: '3' },
])

function onDelete(key: string | number, event: MouseEvent) {
  console.log('Delete', key)
  event.preventDefault()
  data.value = data.value.filter(item => item.key !== key)
}

const columns: TableProps['columns'] = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  {
    title: 'Operations',
    dataIndex: '',
    key: 'd',
    render: (_text: string, record: RecordType) => createNode(CellLink, () => ({
      href: '#',
      text: 'Delete',
      onClick: (event: MouseEvent) => {
        onDelete(record.key, event)
      },
    })),
  },
]

function onAdd() {
  data.value = [
    ...data.value,
    {
      a: 'new data',
      b: 'new data',
      c: 'new data',
      key: Date.now(),
    },
  ]
}

const components = {
  body: { wrapper: AnimationBody },
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Table row with animation</h2>
    <button type="button" @click="onAdd">
      添加
    </button>
    <Table :columns="columns" :data="data" :components="components" />
  </div>
</template>
