<script setup lang="ts">
import localeInfo from '../src/locale/en_US'
import PaginationWithSizeChanger from './parts/PaginationWithSizeChanger.vue'
import '../assets/index.less'

function onShowSizeChange(current: number, pageSize: number) {
  console.log(current)
  console.log(pageSize)
}

function onChange(current: number, pageSize: number) {
  console.log('onChange:current=', current)
  console.log('onChange:pageSize=', pageSize)
}
</script>

<template>
  <PaginationWithSizeChanger
    show-quick-jumper
    show-size-changer
    :default-page-size="20"
    :default-current="5"
    :total="450"
    :locale="localeInfo"
    @show-size-change="onShowSizeChange"
    @change="onChange"
  />
</template>
