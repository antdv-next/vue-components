<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Content from './parts/Content.vue'

const listRef = ref<ListyRef | null>(null)
const items = Array.from({ length: 200 }, (_, index) => {
  const groupItemsCount = 20
  const groupIndex = Math.floor(index / groupItemsCount)
  return {
    id: index + 1,
    name: `${index} (group ${groupIndex})`,
    type: `Group ${groupIndex * groupItemsCount}`,
  }
})

const itemStyle: CSSProperties = {
  padding: '0 12px',
  height: '32px',
  lineHeight: '32px',
  borderBottom: '1px solid rgb(79, 53, 53)',
}

function itemRender(item: any, index: number) {
  return createNode(Content, () => ({
    text: item.name,
    style: { ...itemStyle, height: `${30 + (index % 2 ? -3 : 10)}px` },
  }))
}

const group = {
  key: (item: any) => item.type,
  title: (groupKey: any, groupItems: any[]) => createNode(Content, () => ({
    text: `${groupKey}------${groupItems.length}`,
    style: {
      fontWeight: '600px',
      padding: '0 12px',
      height: '32px',
      lineHeight: '32px',
      borderBottom: '1px solid #f5f5f5',
      backgroundColor: 'gray',
    },
  })),
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <Listy
      ref="listRef"
      :height="320"
      :item-height="32"
      :items="items"
      :item-render="itemRender"
      row-key="id"
      sticky
      :group="group"
    />

    <button @click="listRef?.scrollTo({ key: 100, align: 'top' })">
      Scroll To 100
    </button>
    <button @click="listRef?.scrollTo({ groupKey: 'Group 120', align: 'top' })">
      Scroll To Group 120
    </button>
  </div>
</template>
