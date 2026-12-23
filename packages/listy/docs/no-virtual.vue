<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Content from './parts/Content.vue'
import GroupTitle from './parts/GroupTitle.vue'

const GROUP_META = {
  fruits: {
    title: 'Fruits',
    description: 'Tropical & Seasonal',
    accent: '#f6ffed',
  },
  vegetables: {
    title: 'Vegetables',
    description: 'Leafy & Root',
    accent: '#fff7e6',
  },
  desserts: {
    title: 'Desserts',
    description: 'Sweet & Baked',
    accent: '#f0f5ff',
  },
} as const

type GroupId = keyof typeof GROUP_META

interface ProduceItem {
  id: string
  name: string
  groupId: GroupId
}

const items: ProduceItem[] = [
  { id: 'fruits-1', name: 'Mango', groupId: 'fruits' },
  { id: 'fruits-2', name: 'Pineapple', groupId: 'fruits' },
  { id: 'fruits-3', name: 'Banana', groupId: 'fruits' },
  { id: 'fruits-4', name: 'Grapes', groupId: 'fruits' },
  { id: 'fruits-5', name: 'Peach', groupId: 'fruits' },
  { id: 'fruits-6', name: 'Dragon Fruit', groupId: 'fruits' },
  { id: 'fruits-7', name: 'Papaya', groupId: 'fruits' },
  { id: 'fruits-8', name: 'Lychee', groupId: 'fruits' },
  { id: 'vegetables-1', name: 'Spinach', groupId: 'vegetables' },
  { id: 'vegetables-2', name: 'Bok Choy', groupId: 'vegetables' },
  { id: 'vegetables-3', name: 'Carrot', groupId: 'vegetables' },
  { id: 'vegetables-4', name: 'Kale', groupId: 'vegetables' },
  { id: 'vegetables-5', name: 'Sweet Potato', groupId: 'vegetables' },
  { id: 'vegetables-6', name: 'Beetroot', groupId: 'vegetables' },
  { id: 'vegetables-7', name: 'Asparagus', groupId: 'vegetables' },
  { id: 'vegetables-8', name: 'Broccoli', groupId: 'vegetables' },
  { id: 'vegetables-9', name: 'Okra', groupId: 'vegetables' },
  { id: 'desserts-1', name: 'Cheesecake', groupId: 'desserts' },
  { id: 'desserts-2', name: 'Chocolate Tart', groupId: 'desserts' },
  { id: 'desserts-3', name: 'Panna Cotta', groupId: 'desserts' },
  { id: 'desserts-4', name: 'Macaron', groupId: 'desserts' },
  { id: 'desserts-5', name: 'Brownie', groupId: 'desserts' },
  { id: 'desserts-6', name: 'Tiramisu', groupId: 'desserts' },
  { id: 'desserts-7', name: 'Apple Pie', groupId: 'desserts' },
  { id: 'desserts-8', name: 'Lemon Tart', groupId: 'desserts' },
  { id: 'desserts-9', name: 'Mousse', groupId: 'desserts' },
  { id: 'desserts-10', name: 'Creme Brulee', groupId: 'desserts' },
  { id: 'desserts-11', name: 'Eclair', groupId: 'desserts' },
  { id: 'desserts-12', name: 'Pavlova', groupId: 'desserts' },
  { id: 'desserts-13', name: 'Baklava', groupId: 'desserts' },
  { id: 'desserts-14', name: 'Donut', groupId: 'desserts' },
  { id: 'desserts-15', name: 'Cupcake', groupId: 'desserts' },
  { id: 'desserts-16', name: 'Souffle', groupId: 'desserts' },
]

const GROUP_IDS = Object.keys(GROUP_META) as GroupId[]

const listRef = ref<ListyRef | null>(null)

const itemStyle: CSSProperties = {
  padding: '0 16px',
  height: 40,
  lineHeight: '40px',
  borderBottom: '1px solid #f0f0f0',
  background: '#fff',
}

const getGroupMeta = (groupId: GroupId) => GROUP_META[groupId]

function handleScrollToGroup(groupId: GroupId) {
  listRef.value?.scrollTo({ groupKey: groupId, align: 'top' })
}
function handleScrollToItem(itemId: string) {
  listRef.value?.scrollTo({ key: itemId, align: 'top' })
}

function itemRender(item: ProduceItem, index: number) {
  const baseHeight = 40
  const height = baseHeight + (index % 2 === 0 ? 0 : 10)
  return createNode(Content, () => ({
    text: item.name,
    style: {
      ...itemStyle,
      height: `${height}px`,
      lineHeight: `${height}px`,
    },
  }))
}

const group = {
  key: (item: ProduceItem) => item.groupId,
  title: (groupKey: any, groupItems: ProduceItem[]) => {
    const metadata = getGroupMeta(groupKey)
    return createNode(GroupTitle, () => ({
      title: metadata?.title ?? groupKey,
      description: metadata?.description ?? 'Group items',
      accent: metadata?.accent ?? '#fafafa',
      count: groupItems.length,
    }))
  },
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <Listy
      ref="listRef"
      :height="420"
      :item-height="40"
      :items="items"
      :virtual="false"
      sticky
      row-key="id"
      :item-render="itemRender"
      :group="group"
    />

    <div :style="{ display: 'flex', alignItems: 'center', gap: '8px' }">
      <button v-for="groupId in GROUP_IDS" :key="groupId" @click="handleScrollToGroup(groupId)">
        Scroll to {{ GROUP_META[groupId].title }}
      </button>
      <button @click="handleScrollToItem('desserts-3')">
        Scroll to Panna Cotta
      </button>
      <span>Total Items:{{ items.length }}</span>
    </div>
  </div>
</template>
