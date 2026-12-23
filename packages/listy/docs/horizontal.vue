<script setup lang="ts">
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Block from './parts/Block.vue'

const list = ref<ListyRef>()
const direction = ref<'ltr' | 'rtl'>('ltr')

const items = Array.from({ length: 100 }, (_, id) => ({ id, group: Math.floor(id / 10) }))

const itemRender = (item: any) => createNode(Block, () => ({ text: `Row ${item.id}`.padEnd(120, ' .') }))

const group = {
  key: (item: any) => item.group,
  title: (key: any) => createNode(Block, () => ({ text: `Group ${key}`.padEnd(120, ' -'), background: '#f5f5f5' })),
}
</script>

<template>
  <p>
    <button @click="direction = direction === 'ltr' ? 'rtl' : 'ltr'">
      {{ direction }}
    </button>
    <button @click="list?.scrollTo({ left: 200 })">
      200px to the side
    </button>
  </p>
  <div style="width: 360px">
    <Listy
      ref="list"
      :items="items"
      row-key="id"
      :height="240"
      :item-height="32"
      :scroll-width="800"
      :direction="direction"
      sticky
      :group="group"
      :item-render="itemRender"
    />
  </div>
</template>
