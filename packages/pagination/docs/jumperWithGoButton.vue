<script setup lang="ts">
import Pagination from '@v-c/pagination'
import createNode from '@v-c/util/dist/createNode'
import PaginationWithSizeChanger from './parts/PaginationWithSizeChanger.vue'
import TextButton from './parts/TextButton.vue'
import '../assets/index.less'

function onShowSizeChange(current: number, pageSize: number) {
  console.log(current)
  console.log(pageSize)
}

function onChange(current: number, pageSize: number) {
  console.log('onChange:current=', current)
  console.log('onChange:pageSize=', pageSize)
}

const goButton = () => createNode(TextButton, () => ({ text: '确定' }))
</script>

<template>
  <p> customize node </p>
  <PaginationWithSizeChanger
    show-size-changer
    :show-quick-jumper="{ goButton }"
    :default-page-size="20"
    :default-current="5"
    :total="450"
    @show-size-change="onShowSizeChange"
    @change="onChange"
  />
  <p> default node </p>
  <Pagination
    simple
    :show-quick-jumper="{ goButton: true }"
    :default-current="1"
    :total="50"
  />
</template>
