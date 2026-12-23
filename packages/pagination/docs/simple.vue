<script setup lang="ts">
import Pagination from '@v-c/pagination'
import { ref } from 'vue'
import PaginationWithSizeChanger from './parts/PaginationWithSizeChanger.vue'
import '../assets/index.less'

const pageIndex = ref(1)

function onChange(page: number) {
  pageIndex.value = page
}
</script>

<template>
  <button @click="pageIndex += 1">
    increase
  </button>
  <Pagination simple :current="pageIndex" :total="50" @change="onChange" />
  <br>
  <Pagination :simple="{ readOnly: true }" :current="pageIndex" :total="50" @change="onChange" />
  <br>
  <Pagination simple :default-current="1" :total="50" />
  <br>
  <Pagination simple :default-current="1" :total="50" :show-total="total => `Total ${total} items`" />
  <br>
  <PaginationWithSizeChanger simple :default-current="1" :total="50" show-size-changer />
  <hr>
  <a href="https://github.com/ant-design/ant-design/issues/46671">
    Antd #46671
  </a>
  <PaginationWithSizeChanger simple :default-current="1" :total="50" show-size-changer show-quick-jumper />
</template>
