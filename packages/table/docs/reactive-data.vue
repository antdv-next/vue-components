<script setup lang="ts">
import { reactive, ref } from 'vue'
import Table from '../src'

const data = reactive(Array.from({ length: 4 }, (_, i) => ({ key: i, name: `Name ${i}`, age: 20 + i, address: `Street ${i}` })))
const loading = ref(false)

const columns = [
  { title: 'Name', dataIndex: 'name', key: 'name', width: 120 },
  { title: 'Age', dataIndex: 'age', key: 'age', width: 80, align: 'right' },
  { title: 'Address', dataIndex: 'address', key: 'address', ellipsis: true },
  { title: 'Age + 10', key: 'later', render: (_: any, record: any) => `${record.age + 10}` },
] as any[]
</script>

<template>
  <p>
    <button type="button" @click="data[1]!.age += 1">
      A birthday
    </button>
    <button type="button" @click="data.reverse()">
      Reverse
    </button>
    <button type="button" @click="data.push({ key: Date.now(), name: 'New', age: 1, address: 'None' })">
      Add
    </button>
    <button type="button" @click="data.shift()">
      Remove
    </button>
    <button type="button" @click="loading = !loading">
      Class
    </button>
  </p>
  <Table
    :columns="columns"
    :data="data"
    :class-name="loading ? 'loading' : ''"
    :title="(records: any) => `${records.length} people`"
    :footer="() => 'Footer'"
    empty-text="Nobody"
  />
</template>
