<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table, { Summary } from '../src'
import Totals from './parts/Totals.vue'

const columns = Array.from({ length: 8 }, (_, i) => ({
  title: `Column ${i}`,
  dataIndex: i === 1 ? 'age' : 'name',
  key: `${i}`,
  width: 150,
  fixed: i === 0 ? 'start' : i === 7 ? 'end' : undefined,
  resizable: i > 0 && i < 7,
})) as any[]
const data = Array.from({ length: 20 }, (_, i) => ({ key: i, name: `Name ${i}`, age: 20 + i }))

const table = ref<any>()
const position = ref<any>('bottom')
function summary(records: readonly any[]) {
  return createNode(
    Summary,
    () => ({ fixed: position.value }),
    { default: () => createNode(Totals, () => ({ data: records })) },
  )
}
</script>

<template>
  <p>
    <button type="button" @click="table.scrollTo({ index: 15 })">
      Scroll to row 15
    </button>
    <button type="button" @click="table.scrollTo({ top: 0 })">
      Scroll to the top
    </button>
    <button type="button" @click="position = position === 'top' ? 'bottom' : 'top'">
      Move the summary
    </button>
  </p>
  <Table
    ref="table"
    sticky
    table-layout="fixed"
    :columns="columns"
    :data="data"
    :scroll="{ x: 1200, y: 200 }"
    :summary="summary"
  />
</template>
