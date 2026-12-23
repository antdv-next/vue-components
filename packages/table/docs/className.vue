<script setup lang="ts">
import type { TableProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'
import CellSpan from './parts/CellSpan.vue'
import ExpandedExtra from './parts/ExpandedExtra.vue'

const columns: TableProps['columns'] = [
  {
    title: 'title1',
    dataIndex: 'a',
    className: 'a',
    key: 'a',
    width: 100,
  },
  {
    title: 'title2',
    dataIndex: 'b',
    className: 'b',
    key: 'b',
    width: 100,
  },
  {
    title: 'title3',
    dataIndex: 'c',
    className: 'c',
    key: 'c',
    width: 200,
  },
  {
    title: 'Operations',
    dataIndex: '',
    className: 'd',
    key: 'd',
    render() {
      return createNode(CellLink, () => ({ href: '#', text: 'Operations' }))
    },
  },
]

const data = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]

const longData = Array.from({ length: 5 }, (_, index) =>
  data.map(item => ({ ...item, key: `${index}-${item.key}` }))).flat()

const rowClassName = (_record: any, i: number) => `row-${i}`
const expandedRowClassName = (_record: any, i: number) => `ex-row-${i}`
const expandedRowRender = (record: any) => createNode(ExpandedExtra, () => ({ record }))
const title = () => createNode(CellSpan, () => ({ text: 'title' }))
const footer = () => createNode(CellSpan, () => ({ text: 'footer' }))
</script>

<template>
  <div>
    <h2>rowClassName and className</h2>
    <Table
      :columns="columns"
      :row-class-name="rowClassName"
      :expanded-row-render="expandedRowRender"
      :expanded-row-class-name="expandedRowClassName"
      :data="data"
      class-name="table"
      :title="title"
      :footer="footer"
    />
    <h2>scroll</h2>
    <Table
      :columns="columns"
      :row-class-name="rowClassName"
      :expanded-row-render="expandedRowRender"
      :expanded-row-class-name="expandedRowClassName"
      :data="longData"
      class-name="table"
      :scroll="{ x: 'calc(700px + 50%)', y: 47 * 5 }"
      :title="title"
      :footer="footer"
    />
  </div>
</template>
