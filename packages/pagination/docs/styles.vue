<script setup lang="ts">
import Pagination from '@v-c/pagination'
import '../assets/index.less'
</script>

<template>
  <Pagination :default-current="2" :total="25" style="margin: 100px" />
</template>
