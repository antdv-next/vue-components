<script setup lang="ts">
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
  <h3>默认</h3>
  <PaginationWithSizeChanger
    show-quick-jumper
    show-size-changer
    :default-page-size="20"
    :default-current="5"
    :total="450"
    @show-size-change="onShowSizeChange"
    @change="onChange"
  />
  <h3>禁用</h3>
  <PaginationWithSizeChanger
    show-quick-jumper
    show-size-changer
    :default-page-size="20"
    :default-current="5"
    :total="450"
    disabled
    @show-size-change="onShowSizeChange"
    @change="onChange"
  />
  <h3>单页默认隐藏</h3>
  <PaginationWithSizeChanger
    show-quick-jumper
    show-size-changer
    :total="8"
    @show-size-change="onShowSizeChange"
    @change="onChange"
  />
  <br>
  <PaginationWithSizeChanger
    show-quick-jumper
    show-size-changer
    :page-size="10"
    :total="8"
    @show-size-change="onShowSizeChange"
    @change="onChange"
  />
</template>
