<script setup lang="ts">
import type { RenderExpandIconProps } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import ExpandedExtra from './parts/ExpandedExtra.vue'
import ExpandTextIcon from './parts/ExpandTextIcon.vue'

const data = [
  { key: 0, a: '123' },
  { key: 1, a: 'cdd', b: 'edd' },
  { key: 2, a: '1333', c: 'eee', d: 2 },
]

const columns = [
  { title: 'title 1', dataIndex: 'a', key: 'a', width: 100 },
  { title: 'title 2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title 3', dataIndex: 'c', key: 'c', width: 200 },
]

const expandable = {
  expandRowByClick: true,
  expandedRowRender: (record: any) => createNode(ExpandedExtra, () => ({ record })),
  onExpand: (expanded: boolean, record: any) => {
    console.log('onExpand', expanded, record)
  },
  expandIcon: (props: RenderExpandIconProps<any>) => createNode(ExpandTextIcon, () => props),
}
</script>

<template>
  <Table :columns="columns" :data="data" :expandable="expandable" />
</template>
