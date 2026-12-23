<script setup lang="ts">
import type { ColumnType } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import ClickSummary from './parts/ClickSummary.vue'

interface RecordType {
  a: string
  b?: string
  c?: string
  d: number
  key: string
}

const columns: ColumnType<RecordType>[] = [
  { title: 'title1', dataIndex: 'a', key: 'a' },
  { title: 'title2', dataIndex: 'b', key: 'b' },
  { title: 'title3', dataIndex: 'c', key: 'c' },
  { title: 'title4', dataIndex: 'd', key: 'd' },
]

const data: RecordType[] = [
  { a: 'cdd', b: 'edd12221', d: 3, key: '2' },
  { a: '133', c: 'edd12221', d: 2, key: '3' },
  { a: '133', c: 'edd12221', d: 2, key: '4' },
]

function onClick(event: MouseEvent) {
  event.stopPropagation()
  alert('click summary row will trigger the click event')
}

const summary = () => createNode(ClickSummary, () => ({ onClick }))
</script>

<template>
  <div :style="{ width: '800px' }">
    <Table :columns="columns" :data="data" :summary="summary" />
  </div>
</template>
