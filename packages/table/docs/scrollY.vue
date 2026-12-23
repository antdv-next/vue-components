<script setup lang="ts">
import type { Reference } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table from '../src'
import CellLink from './parts/CellLink.vue'

const data = Array.from({ length: 20 }, (_, i) => ({
  key: i,
  a: `a${i}`,
  b: `b${i}`,
  c: `c${i}`,
}))

const tableRef = ref<Reference | null>(null)
const showBody = ref(true)

function toggleBody(event: MouseEvent) {
  event.preventDefault()
  showBody.value = !showBody.value
}

const columns = [
  { title: 'title1', key: 'a', dataIndex: 'a', width: 100 },
  { id: '123', title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', key: 'c', dataIndex: 'c', width: 200 },
  {
    title: () => createNode(CellLink, () => ({
      href: '#',
      text: `${showBody.value ? '隐藏' : '显示'}体`,
      onClick: toggleBody,
    })),
    key: 'x',
    width: 200,
    render: () => createNode(CellLink, () => ({ href: '#', text: 'Operations' })),
  },
]
</script>

<template>
  <div>
    <h2>scroll body table</h2>
    <button @click="tableRef?.scrollTo({ top: 9999 })">
      Scroll To End
    </button>
    <button @click="tableRef?.scrollTo({ key: 9 })">
      Scroll To key 9
    </button>
    <button @click="tableRef?.scrollTo({ top: 0 })">
      Scroll To top
    </button>
    <button @click="tableRef?.scrollTo({ index: 5, offset: -10 })">
      Scroll To Index 5 + Offset -10
    </button>
    <button @click="tableRef?.scrollTo({ key: 6, offset: -10 })">
      Scroll To Key 6 + Offset -10
    </button>
    <Table
      ref="tableRef"
      :columns="columns"
      :data="data"
      :scroll="{ y: 300 }"
      :row-key="record => record.key"
      :on-row="() => ({ style: { backgroundColor: 'red' } })"
    />
    <h3>Column align issue</h3>
    <p>https://github.com/ant-design/ant-design/issues/54889</p>
    <Table :columns="columns" :data="data" sticky :scroll="{ y: 300, x: 2000 }" />
  </div>
</template>
