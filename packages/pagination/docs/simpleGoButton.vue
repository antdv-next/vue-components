<script setup lang="ts">
import Pagination from '@v-c/pagination'
</script>

<template>
  <Pagination simple :default-current="2" :total="50" />
  <Pagination :simple="{ readOnly: true }" :default-current="2" :total="50" />
  <Pagination simple :show-quick-jumper="{ goButton: 'go' }" :default-current="2" :total="50" />
</template>
