<script setup lang="ts">
import type { ColumnType } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table, { Summary } from '../src'
import FixedSummaryRow from './parts/FixedSummaryRow.vue'
import FixedTallTitle from './parts/FixedTallTitle.vue'

interface RecordType {
  a: string
  b?: string
  c?: string
  d: number
  key: string
}

const columns: ColumnType<RecordType>[] = [
  { title: 'title1', dataIndex: 'a', key: 'a', width: 100, fixed: 'left' },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100, fixed: 'left', ellipsis: true },
  { title: 'title3', dataIndex: 'c', key: 'c' },
  { title: 'title4', dataIndex: 'b', key: 'd' },
  { title: 'title5', dataIndex: 'b', key: 'e' },
  { title: 'title6', dataIndex: 'b', key: 'f' },
  {
    title: () => createNode(FixedTallTitle),
    dataIndex: 'b',
    key: 'g',
  },
  { title: 'title8', dataIndex: 'b', key: 'h' },
  { title: 'title9', dataIndex: 'b', key: 'i' },
  { title: 'title10', dataIndex: 'b', key: 'j' },
  { title: 'title11', dataIndex: 'b', key: 'k', width: 50, fixed: 'right' },
  { title: 'title12', dataIndex: 'b', key: 'l', width: 100, fixed: 'right' },
]

const data: RecordType[] = [
  {
    a: '123',
    b: 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    d: 3,
    key: '1',
  },
  { a: 'cdd', b: 'edd12221', d: 3, key: '2' },
  { a: '133', c: 'edd12221', d: 2, key: '3' },
  { a: '133', c: 'edd12221', d: 2, key: '4' },
  { a: '133', c: 'edd12221', d: 2, key: '5' },
  { a: '133', c: 'edd12221', d: 2, key: '6' },
  { a: '133', c: 'edd12221', d: 2, key: '7' },
  { a: '133', c: 'edd12221', d: 2, key: '8' },
  { a: '133', c: 'edd12221', d: 2, key: '9' },
]

for (let i = 0; i < 20; i += 1) {
  const str = `str_${i}`
  data.push({
    a: str,
    b: str,
    d: i,
    key: str,
  })
}

const sticky = ref(true)
const stickyTop = ref(true)

function renderSummary() {
  return createNode(
    Summary,
    () => ({ fixed: stickyTop.value ? 'top' : 'bottom' }),
    { default: () => createNode(FixedSummaryRow) },
  )
}
</script>

<template>
  <div :style="{ width: '800px' }">
    <label><input type="checkbox" :checked="sticky" @change="sticky = !sticky">Sticky Summary</label>
    <label><input type="checkbox" :checked="stickyTop" @change="stickyTop = !stickyTop">Sticky Top</label>

    <Table
      :sticky="sticky"
      :columns="columns"
      :expanded-row-render="({ b, c }) => b || c"
      :scroll="{ x: 1200, y: sticky ? undefined : 800 }"
      :data="data"
      :summary="renderSummary"
    />
  </div>
</template>
