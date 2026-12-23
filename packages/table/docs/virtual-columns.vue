<script setup lang="ts">
import type { ColumnsType } from '../src'
import { shallowRef } from 'vue'
import { VirtualTable } from '../src'

interface RecordType {
  a: string
  b?: string
  c?: string
}

const columns1: ColumnsType = [
  { title: 'title1', dataIndex: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', width: 100 },
  {
    title: 'title13',
    dataIndex: 'c',
  },
]

const columns2: ColumnsType = [
  { title: 'title1', dataIndex: 'a', width: 100 },
  { title: 'title2', dataIndex: 'b', width: 100 },
]

const columns3: ColumnsType = [
  { title: 'title1', dataIndex: 'a', width: 500 },
  { title: 'title2', dataIndex: 'b', width: 500 },
]

const data: RecordType[] = Array.from({ length: 4 * 10000 }).fill(null).map((_, index) => ({
  a: `a${index}`,
  b: `b${index}`,
  c: `c${index}`,
}))

const columns = shallowRef(columns1)
</script>

<template>
  <div :style="{ width: '800px', padding: '0 64px' }">
    <label><input type="radio" :checked="columns === columns1" @change="columns = columns1">Fill Rest</label>
    <label><input type="radio" :checked="columns === columns2" @change="columns = columns2">Stretch</label>
    <label><input type="radio" :checked="columns === columns3" @change="columns = columns3">Over Size</label>

    <VirtualTable
      :get-container-width="(_, w) => w - 1"
      :columns="columns"
      :scroll="{ y: 200 }"
      :data="data"
      row-key="a"
    />
  </div>
</template>
