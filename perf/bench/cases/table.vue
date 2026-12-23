<script setup lang="ts">
import Table from '@v-c/table'
import { computed } from 'vue'

const props = defineProps<{ rows: boolean[] }>()

// One table with a body row per row, which is what a page has many of. A record stays the
// same object until its value changes, as in an app that replaces the edited one.
const createRecords = (on: boolean) => props.rows.map((_, key) => ({ key, name: `Name ${key}`, age: key % 90, state: on ? 'on' : 'off' }))
const records = [createRecords(false), createRecords(true)]
const data = computed(() => props.rows.map((on, i) => records[Number(on)]![i]!))

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', width: 100, fixed: 'start' },
  { title: 'Age', dataIndex: 'age', key: 'age', width: 80, align: 'right' },
  { title: 'State', dataIndex: 'state', key: 'state', width: 80 },
  { title: 'Rendered', dataIndex: 'state', key: 'rendered', render: (state: string) => `is ${state}` },
  { title: 'Same', dataIndex: 'name', key: 'same', ellipsis: true, onCell: () => ({ class: 'same' }) },
] as any[]
</script>

<template>
  <Table :columns="columns" :data="data" />
</template>
