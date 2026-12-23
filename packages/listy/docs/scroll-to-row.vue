<script setup lang="ts">
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Block from './parts/Block.vue'

const list = ref<ListyRef>()

const items = Array.from({ length: 200 }, (_, id) => ({ id }))

function itemRender(item: any, index: number) {
  return createNode(Block, () => ({ text: `Row ${item.id}`, height: index % 2 ? 28 : 40 }))
}
</script>

<template>
  <p>
    <button @click="list?.scrollTo(0)">
      Top
    </button>
    <button @click="list?.scrollTo({ key: 100, align: 'top' })">
      Row 100 at the top
    </button>
    <button @click="list?.scrollTo({ key: 60, align: 'bottom' })">
      Row 60 at the bottom
    </button>
  </p>
  <Listy ref="list" :items="items" row-key="id" :height="320" :item-height="32" :item-render="itemRender" />
</template>
