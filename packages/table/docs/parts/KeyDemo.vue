<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Table from '../../src'
import CellLink from './CellLink.vue'
import CheckBox from './CheckBox.vue'

interface RecordType {
  a: string
  b?: string
  c?: string
  d?: number
}

const props = defineProps<{ data: RecordType[] }>()

const stateData = ref<RecordType[]>(props.data.slice())

function remove(index: number) {
  const nextData = stateData.value.slice()
  nextData.splice(index, 1)
  stateData.value = nextData
}

function handleClick(index: number) {
  return (event: MouseEvent) => {
    event.preventDefault()
    remove(index)
  }
}

function renderAction(_o: any, _row: RecordType, index: number) {
  return createNode(CellLink, () => ({ href: '#', text: 'Delete', onClick: handleClick(index) }))
}

const columns = [
  {
    title: 'title1',
    dataIndex: 'a',
    key: 'a',
    width: 100,
    render: (a: string) => createNode(CheckBox, () => ({ id: a })),
  },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  { title: 'Operations', dataIndex: '', key: 'x', render: renderAction },
]
</script>

<template>
  <Table :columns="columns" :data="stateData" class-name="table" :row-key="record => record.a" />
</template>
