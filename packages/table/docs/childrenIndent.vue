<script setup lang="ts">
import type { TableProps } from '../src'
import type { Key, RenderExpandIconProps } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import ExpandTextIcon from './parts/ExpandTextIcon.vue'

interface RecordType {
  key: string | number
  name: string
  age: number
  address: string
  children?: RecordType[]
  operation?: string
}

const columns: TableProps<RecordType>['columns'] = [
  {
    title: 'Name',
    dataIndex: 'name',
    key: 'name',
    width: 400,
    shouldCellUpdate: () => false,
  },
  {
    title: 'Age',
    dataIndex: 'age',
    key: 'age',
    width: 100,
  },
  {
    title: 'Address',
    dataIndex: 'address',
    key: 'address',
    width: 200,
  },
  {
    title: 'Operations',
    dataIndex: 'operation',
    key: 'x',
    width: 150,
  },
]

const data: RecordType[] = [
  {
    key: 1,
    name: 'a',
    age: 32,
    address: 'I am a',
    children: [
      {
        key: 11,
        name: 'aa',
        age: 33,
        address: 'I am aa',
      },
      {
        key: 12,
        name: 'ab',
        age: 33,
        address: 'I am ab',
        children: [
          {
            key: 121,
            name: 'aba',
            age: 33,
            address: 'I am aba',
          },
        ],
      },
      {
        key: 13,
        name: 'ac',
        age: 33,
        address: 'I am ac',
        children: [
          {
            key: 131,
            name: 'aca',
            age: 33,
            address: 'I am aca',
            children: [
              {
                key: 1311,
                name: 'acaa',
                age: 33,
                address: 'I am acaa',
              },
              {
                key: 1312,
                name: 'acab',
                age: 33,
                address: 'I am acab',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    key: 2,
    name: 'b',
    age: 32,
    address: 'I am b',
  },
]

const expandIcon = (props: RenderExpandIconProps<RecordType>) => createNode(ExpandTextIcon, () => props)

function onExpand(expanded: boolean, record: RecordType) {
  console.log('onExpand', expanded, record)
}

function onExpandedRowsChange(keys: readonly Key[]) {
  console.log('Expanded Keys:', keys)
}
</script>

<template>
  <Table
    default-expand-all-rows
    :columns="columns"
    :data="data"
    :indent-size="30"
    :expand-icon="expandIcon"
    @expand="onExpand"
    @expanded-rows-change="onExpandedRowsChange"
  />
</template>
