<script setup lang="ts">
import Pagination from '@v-c/pagination'
import '../assets/index.less'

const showTotal1 = (total: number) => `Total ${total} items`
const showTotal2 = (total: number, range: number[]) => `${range[0]} - ${range[1]} of ${total} items`
const showTotal3 = (total: number, range: number[]) => `${range[0]} - ${range[1]} of ${total} items`
</script>

<template>
  <Pagination :show-total="showTotal1" :total="455" />
  <br>
  <Pagination :show-total="showTotal2" :total="455" />
  <br>
  <Pagination :show-total="showTotal3" :total="0" />
</template>
