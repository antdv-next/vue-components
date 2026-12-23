<script setup lang="ts">
import Pagination from '@v-c/pagination'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Pagination v-for="(on, i) in rows" :key="i" :total="100" :current="on ? 2 : 1" />
</template>
