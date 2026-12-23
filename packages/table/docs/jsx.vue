<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Table, { Column, ColumnGroup } from '../src'
import CellLink from './parts/CellLink.vue'

const data = [
  { a: '123', key: '1' },
  { a: 'cdd', b: 'edd', key: '2' },
  { a: '1333', c: 'eee', d: 2, key: '3' },
]
</script>

<template>
  <div>
    <h2>JSX table</h2>
    <Table :data="data">
      <ColumnGroup title="Bazinga">
        <Column key="a" title="title1" data-index="a" :width="100" />
        <Column key="b" title="title2" data-index="b" :width="100" />
      </ColumnGroup>
      <Column key="c" title="title3" data-index="c" :width="200" />
      <Column
        key="d"
        title="Operations"
        data-index=""
        :render="() => createNode(CellLink, () => ({ href: '#', text: 'Operations' }))"
      />
    </Table>
  </div>
</template>
