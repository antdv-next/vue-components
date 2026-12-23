<script setup lang="ts">
import type { PaginationProps } from '@v-c/pagination'
import Pagination from '@v-c/pagination'
import createNode from '@v-c/util/dist/createNode'
import Link from './parts/Link.vue'
import TextBlock from './parts/TextBlock.vue'
import TextButton from './parts/TextButton.vue'
import '../assets/index.less'

type ItemRender = PaginationProps['itemRender']

const itemRender: ItemRender = (current, type, element) => {
  if (type === 'page') {
    return createNode(Link, () => ({ href: `#${current}`, text: String(current) }))
  }
  return element
}

const textItemRender: ItemRender = (_current, type, element) => {
  if (type === 'prev') {
    return 'Prev'
  }
  if (type === 'next') {
    return 'Next'
  }
  return element
}

const buttonItemRender: ItemRender = (_current, type, element) => {
  if (type === 'prev') {
    return createNode(TextButton, () => ({ text: 'Prev' }))
  }
  if (type === 'next') {
    return createNode(TextButton, () => ({ text: 'Next' }))
  }
  return element
}

const divItemRender: ItemRender = (_current, type, element) => {
  if (type === 'prev') {
    return createNode(TextBlock, () => ({ text: 'Prev' }))
  }
  if (type === 'next') {
    return createNode(TextBlock, () => ({ text: 'Next' }))
  }
  return element
}
</script>

<template>
  <Pagination :total="100" :item-render="itemRender" />
  <Pagination :total="100" :item-render="textItemRender" />
  <Pagination :total="100" :item-render="buttonItemRender" />
  <Pagination :total="100" :item-render="divItemRender" />
</template>
