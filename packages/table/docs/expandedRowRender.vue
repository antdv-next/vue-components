<script setup lang="ts">
import type { ColumnType } from '../src'
import type { Key } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import CellSpan from './parts/CellSpan.vue'
import ExpandedExtra from './parts/ExpandedExtra.vue'
import { useCheckbox } from './utils/useInput.ts'

interface RecordType {
  key: Key
  a: string
  b?: string
  c?: string
  d?: number
}

const tableData: RecordType[] = [
  { key: 0, a: '123' },
  { key: 1, a: 'cdd', b: 'edd' },
  { key: 2, a: '1333', c: 'eee', d: 2 },
]

for (let i = 0; i < 10; i += 1) {
  const str = `${i}`
  tableData.push({
    key: i * 10 + 99,
    a: str.repeat(3),
    b: str.repeat(5),
    c: str.repeat(7),
    d: i,
  })
}

const data = ref<RecordType[]>(tableData)
const expandedRowKeys = ref<Key[]>([])
const [columnTitle, onColumnTitleChange] = useCheckbox(false)
const [expandRowByClick, onExpandRowByClick] = useCheckbox(false)
const [fixColumns, onFixColumns] = useCheckbox(false)
const [scrollX, onScrollX] = useCheckbox(false)
const [fixHeader, onFixHeader] = useCheckbox(false)
const [expandIconPosition, onExpandIconPosition] = useCheckbox(false)
const [fixExpand, onFixExpand] = useCheckbox(false)

function remove(index: number) {
  const nextData = data.value.slice()
  nextData.splice(index, 1)
  data.value = nextData
}

function renderAction(_o: any, _row: RecordType, index: number) {
  return createNode(CellLink, () => ({
    href: '#',
    text: 'Delete',
    onClick: (event: MouseEvent) => {
      event.preventDefault()
      remove(index)
    },
  }))
}

const columns = computed<ColumnType<RecordType>[]>(() => {
  const next: ColumnType<RecordType>[] = [
    { title: 'title 1', dataIndex: 'a', key: 'a', width: 100 },
    { title: 'title 2', dataIndex: 'b', key: 'b', width: 100 },
    { title: 'title 3', dataIndex: 'c', key: 'c', width: 200 },
    { title: 'Operation', key: 'x', render: renderAction },
  ]

  if (fixColumns.value) {
    next.unshift({ title: 'fix left 2', dataIndex: 'a', width: 100, fixed: 'left' })
    next.unshift({ title: 'fix left 1', dataIndex: 'a', width: 100, fixed: true })
    next.push({ title: 'fix right', dataIndex: 'a', width: 100, fixed: 'right' })
  }

  if (fixExpand.value) {
    next.unshift({ title: 'test ', dataIndex: 'a', width: 200 })
    next.unshift({ title: 'test ', dataIndex: 'a', width: 200 })
    next.unshift({ title: 'test ', dataIndex: 'a', width: 200 })
    next.unshift({ title: 'test ', dataIndex: 'a', width: 200 })
  }

  return next
})

function onExpand(expanded: boolean, record: RecordType) {
  console.log('onExpand', expanded, record)
}

function onExpandedRowsChange(rows: readonly Key[]) {
  expandedRowKeys.value = [...rows]
}

const rowExpandable = (record: RecordType) => record.key !== 1

function expandedRowRender(record: RecordType, _index: number, _indent: number, expanded: boolean) {
  return expanded ? createNode(ExpandedExtra, () => ({ record })) : null
}

const expandable = computed(() => ({
  columnTitle: columnTitle.value ? () => createNode(CellSpan, () => ({ text: 'title' })) : '',
  expandRowByClick: expandRowByClick.value,
  expandedRowRender,
  expandedRowKeys: expandedRowKeys.value,
  onExpandedRowsChange,
  onExpand,
  rowExpandable,
  ...(expandIconPosition.value ? { expandIconColumnIndex: 1 } : {}),
  fixed: fixExpand.value,
}))
</script>

<template>
  <div>
    <button v-if="expandedRowKeys.length > 0" type="button" @click="expandedRowKeys = []">
      Close All
    </button>
    <button v-else type="button" @click="expandedRowKeys = [0, 1, 2]">
      Expand All
    </button>
    <label><input type="checkbox" :checked="columnTitle" @change="onColumnTitleChange">Expand Column Title</label>
    <label><input type="checkbox" :checked="expandRowByClick" @change="onExpandRowByClick">Expand Row by Click</label>
    <label><input type="checkbox" :checked="fixColumns" @change="onFixColumns">Fix Columns</label>
    <label><input type="checkbox" :checked="scrollX" @change="onScrollX">ScrollX</label>
    <label><input type="checkbox" :checked="fixHeader" @change="onFixHeader">Fix Header</label>
    <label><input type="checkbox" :checked="expandIconPosition" @change="onExpandIconPosition">Change Expand Icon Position</label>
    <label><input type="checkbox" :checked="fixExpand" @change="onFixExpand">Change Expand Icon Fixed</label>
    <Table
      :columns="columns"
      :expandable="expandable"
      :scroll="{ x: fixColumns || scrollX ? 2000 : undefined, y: fixHeader ? 300 : undefined }"
      :data="data"
    />
  </div>
</template>
