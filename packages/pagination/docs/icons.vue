<script setup lang="ts">
import Pagination from '@v-c/pagination'

const nextIcon: any = ({ disabled }: any) => disabled ? 'end' : 'next'
</script>

<template>
  <Pagination
    :total="200"
    :default-current="19"
    prev-icon="<"
    :next-icon="nextIcon"
    jump-prev-icon="<<"
    jump-next-icon=">>"
    align="center"
    :class-names="{ item: 'demo-item' }"
    :styles="{ item: { fontWeight: 'bold' } }"
  />
</template>
