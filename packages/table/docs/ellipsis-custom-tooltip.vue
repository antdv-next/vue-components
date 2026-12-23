<script setup lang="ts">
import type { TableProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import CellSpan from './parts/CellSpan.vue'
import EllipsisTooltip from './parts/EllipsisTooltip.vue'
import './assets/index.less'
import '../../tooltip/docs/assets/bootstrap.less'

function createColumns(length: number) {
  return Array.from({ length }, (_, i) => ({
    title: 'description',
    dataIndex: 'description',
    key: `description ${i + 1}`,
    ellipsis: {
      showTitle: false,
    },
    ...(i === 0 ? { width: 50 } : null),
    render(description: string) {
      return createNode(EllipsisTooltip, () => ({ description }))
    },
  }))
}

const columns: TableProps['columns'] = [
  {
    title: 'name',
    dataIndex: 'name',
    width: 100,
    ellipsis: {
      showTitle: false,
    },
    render: (name: string) => createNode(CellSpan, () => ({ title: name, text: name })),
  },
  ...createColumns(10),
  {
    title: 'Operations',
    key: 'operations',
    ellipsis: {
      showTitle: false,
    },
    render() {
      return createNode(CellLink, () => ({ href: '#', title: 'Operations', text: 'Operations' }))
    },
  },
]

const data = [
  { name: 'jack', description: 'description description', key: '1' },
  { name: 'jackjackjackjackjackjack', description: 'description description', key: '2' },
  { name: 'jack ma', description: 'description description', key: '3' },
  { name: 'jack nickson', description: 'description description', key: '4' },
]
</script>

<template>
  <div>
    <h2>Table ellipsis custom tooltip</h2>
    <Table :columns="columns" :data="data" />
  </div>
</template>
