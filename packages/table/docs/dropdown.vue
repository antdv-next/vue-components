<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table from '../src'
import FilterTitle from './parts/FilterTitle.vue'

const data = Array.from({ length: 10 }, (_, i) => ({
  key: i,
  a: `a${i}`,
  b: `b${i}`,
  c: `c${i}`,
}))

const visible = ref(false)
const filters = ref<string[]>([])

function toggleFilter(key: string) {
  if (filters.value.includes(key)) {
    filters.value = filters.value.filter(item => item !== key)
  }
  else {
    filters.value = [...filters.value, key]
  }
}

function confirmFilter() {
  console.log(filters.value.join(','))
  visible.value = false
}

const columns = [
  {
    title: () => createNode(FilterTitle, () => ({
      visible: visible.value,
      filters: filters.value,
      onToggleVisible: () => {
        visible.value = !visible.value
      },
      onToggleFilter: toggleFilter,
      onConfirm: confirmFilter,
    })),
    key: 'a',
    dataIndex: 'a',
    width: 100,
  },
  { title: 'title2', key: 'b', dataIndex: 'b', width: 100 },
  { title: 'title3', key: 'c', dataIndex: 'c', width: 200 },
]
</script>

<template>
  <Table :columns="columns" :data="data" :row-key="(record: any) => record.key" />
</template>
