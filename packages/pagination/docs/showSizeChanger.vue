<script setup lang="ts">
import PaginationWithSizeChanger from './parts/PaginationWithSizeChanger.vue'
import '../assets/index.less'

function onPageSizeChange(value: number | string) {
  console.log(value)
}

const sizeChangerProps = {
  options: [
    { value: 10, label: '10 条每页' },
    { value: 25, label: '25 条每页' },
    { value: 100, label: '100 条每页' },
  ],
  onChange: onPageSizeChange,
}
</script>

<template>
  <PaginationWithSizeChanger :default-current="1" :total="50" :show-size-changer="false" />
  <PaginationWithSizeChanger :default-current="1" :total="50" show-size-changer />
  <PaginationWithSizeChanger :default-current="1" show-size-changer :size-changer-props="sizeChangerProps" />
</template>
