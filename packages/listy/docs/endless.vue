<script setup lang="ts">
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Block from './parts/Block.vue'

const list = ref<ListyRef>()
const loading = ref(false)

function createBatch(start: number) {
  return Array.from({ length: 30 }, (_, index) => ({ id: start + index }))
}

const items = ref(createBatch(0))

function onScroll(e: Event) {
  const { scrollHeight, scrollTop, clientHeight } = e.currentTarget as HTMLElement
  if (loading.value || scrollHeight - scrollTop - clientHeight > 1)
    return
  loading.value = true
  setTimeout(() => {
    items.value = [...items.value, ...createBatch(items.value.length)]
    loading.value = false
  }, 300)
}

const itemRender = (item: any) => createNode(Block, () => ({ text: `Row ${item.id}` }))
</script>

<template>
  <Listy ref="list" :items="items" row-key="id" :height="320" :item-height="32" :item-render="itemRender" @scroll="onScroll" />
  <p>
    <button @click="list?.scrollTo({ key: items.length - 1, align: 'bottom' })">
      Last row
    </button>
    {{ items.length }} rows<span v-if="loading">, loading</span>
  </p>
</template>
