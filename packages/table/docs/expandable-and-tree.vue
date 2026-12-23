<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table from '../src'
import NameCell from './parts/NameCell.vue'

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name' },
  { title: 'Age', dataIndex: 'age', key: 'age' },
]
const data = Array.from({ length: 3 }, (_, i) => ({ key: `${i}`, name: `Name ${i}`, age: 20 + i }))
const treeData = data.map(record => ({ ...record, children: [{ ...record, key: `${record.key}-0`, name: `${record.name}, child` }] }))

const keys = ref<any[]>(['0'])
const expandable = {
  showExpandAll: true,
  rowExpandable: (record: any) => record.key !== '2',
  expandedRowRender: (record: any) => createNode(NameCell, () => ({ record })),
}
</script>

<template>
  <Table
    :columns="columns"
    :data="data"
    :expandable="{ ...expandable, expandedRowKeys: keys, onExpandedRowsChange: (next: any) => keys = [...next] }"
  />
  <p>Expanded: {{ keys.join(', ') }}</p>
  <Table :columns="columns" :data="treeData" :expandable="{ defaultExpandAllRows: true, expandRowByClick: true }" />
</template>
