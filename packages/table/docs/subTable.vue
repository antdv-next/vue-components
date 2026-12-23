<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Table from '../src'
import CellLink from './parts/CellLink.vue'

function generateData() {
  const temp = []

  for (let i = 0; i < 100; i += 1) {
    temp.push({
      a: i,
      b: 'bbbb'.repeat(Math.floor(Math.random() * 10)),
      children: [
        {
          a: `${i}_${i}`,
          b: 'test',
          children: [
            {
              a: `${i}_${i}_${i}`,
              b: 'testtest',
            },
            {
              a: `${i}_${i}_${i}_${i}`,
              b: 'testtest',
            },
            {
              a: `${i}_${i}_${i}_${i}_${i}`,
              b: 'testtest',
            },
          ],
        },
      ],
    })
  }

  return temp
}

const data = generateData()

function handleClick(record: any, event: MouseEvent) {
  event.preventDefault()
  console.log(record.a)
}

const columns = [
  {
    title: 'title1',
    dataIndex: 'a',
    key: 'a',
    width: 100,
    render(_text: any, _record: any, index: number) {
      return index
    },
  },
  { title: 'title2', dataIndex: 'b', key: 'b', width: 100 },
  { title: 'title3', dataIndex: 'c', key: 'c', width: 200 },
  {
    title: 'Operations',
    dataIndex: '',
    key: 'x',
    render: (_text: any, record: any) => createNode(CellLink, () => ({
      href: '#',
      text: `click ${record.a}`,
      onClick: (event: MouseEvent) => handleClick(record, event),
    })),
  },
]
</script>

<template>
  <div>
    <h2>sub table</h2>
    <Table :columns="columns" :data="data" :row-key="record => record.a" :scroll="{ y: 500 }" />
  </div>
</template>
