<script setup lang="ts">
import Pagination from '@v-c/pagination'
import { ref } from 'vue'
import '../assets/index.less'

const current = ref(3)

function setShowTitleState(page: number) {
  console.log(page)
  current.value = page
}
</script>

<template>
  <div>
    <Pagination
      :current="current"
      :total="80"
      show-less-items
      :show-title="false"
      @change="setShowTitleState"
    />
    <Pagination
      show-less-items
      :default-current="1"
      :total="60"
      :show-title="false"
    />
  </div>
</template>
