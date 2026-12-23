<script setup lang="ts">
import { ref } from 'vue'
import PaginationWithSizeChanger from './parts/PaginationWithSizeChanger.vue'
import '../assets/index.less'

const pageSize = ref(15)

function onShowSizeChange(current: number, nextPageSize: number) {
  console.log(current)
  pageSize.value = nextPageSize
}
</script>

<template>
  <div style="margin: 10px">
    <PaginationWithSizeChanger
      show-size-changer
      :page-size="pageSize"
      :default-current="3"
      :total="40"
      @show-size-change="onShowSizeChange"
    />
    <PaginationWithSizeChanger
      :page-size="pageSize"
      :default-current="3"
      :total="50"
      @show-size-change="onShowSizeChange"
    />
    <PaginationWithSizeChanger
      :page-size="pageSize"
      :default-current="3"
      :total="60"
      @show-size-change="onShowSizeChange"
    />
    <PaginationWithSizeChanger
      :show-size-changer="false"
      :page-size="pageSize"
      :default-current="3"
      :total="60"
      @show-size-change="onShowSizeChange"
    />
  </div>
</template>
