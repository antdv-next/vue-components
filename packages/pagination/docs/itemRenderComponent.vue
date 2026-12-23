<script setup lang="ts">
import type { PaginationProps } from '@v-c/pagination'
import Pagination from '@v-c/pagination'
import createNode from '@v-c/util/dist/createNode'
import Link from './parts/Link.vue'

type ItemRender = NonNullable<PaginationProps['itemRender']>

const textRender: ItemRender = (_page, type, element) => type === 'prev' ? 'Prev' : type === 'next' ? 'Next' : element

const componentRender: ItemRender = (page, type, element) =>
  type === 'page' ? createNode(Link, () => ({ href: `#${page}`, text: `#${page}` })) : element

const pagesOnly: ItemRender = (_page, type, element) => type === 'page' ? element : null
</script>

<template>
  <Pagination :total="100" :item-render="textRender" />
  <Pagination :total="100" :item-render="componentRender" />
  <Pagination :total="100" :item-render="pagesOnly" />
</template>
