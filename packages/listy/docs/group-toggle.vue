<script setup lang="ts">
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Block from './parts/Block.vue'

const list = ref<ListyRef>()
const virtual = ref(true)
const sticky = ref(true)

const items = Array.from({ length: 240 }, (_, id) => ({ id, group: Math.floor(id / 12) }))

function itemRender(item: any, index: number) {
  return createNode(Block, () => ({ text: `Row ${item.id}`, height: [30, 42, 54][index % 3] }))
}

const group = {
  key: (item: any) => item.group,
  title: (key: any, groupItems: any[]) => createNode(Block, () => ({
    text: `Group ${key} (${groupItems.length})`,
    height: [32, 56, 80][key % 3],
    background: '#e6f4ff',
  })),
}
</script>

<template>
  <p>
    <label><input v-model="virtual" type="checkbox"> virtual</label>
    <label><input v-model="sticky" type="checkbox"> sticky</label>
    <button @click="list?.scrollTo({ groupKey: 7, align: 'top' })">
      Group 7
    </button>
    <button @click="list?.scrollTo({ groupKey: 19, align: 'top' })">
      Last group
    </button>
    <button @click="list?.scrollTo({ key: 100, align: 'top' })">
      Row 100, below the header
    </button>
  </p>
  <Listy
    ref="list"
    :items="items"
    row-key="id"
    :height="320"
    :item-height="32"
    :virtual="virtual"
    :sticky="sticky"
    :group="group"
    :item-render="itemRender"
  />
</template>
