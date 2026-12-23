<script setup lang="ts">
import type { TableProps } from '../src'
import Table from '../src'

interface RecordType {
  a?: string
}

const data = [{ a: 'A' }, { a: 'B' }, { a: 'C' }]

const columns: TableProps<RecordType>['columns'] = [{ title: 'title', dataIndex: 'a' }]
</script>

<template>
  <Table :columns="columns" :data="data" :row-hoverable="false" />
</template>
