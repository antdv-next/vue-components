<script setup lang="ts">
import Pagination from '@v-c/pagination'
import { ref } from 'vue'
import '../assets/index.less'

const current = ref(1)

function handleChange(page: number) {
  current.value = page
}
</script>

<template>
  <Pagination :total="25" :current="current" @change="handleChange" />
</template>
