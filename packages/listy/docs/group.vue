<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Listy from '../src'
import Content from './parts/Content.vue'

const listRef = ref<ListyRef | null>(null)

const groupSize = 12
const total = 240
const groupCount = Math.ceil(total / groupSize)
const groupKeys = computed(
  () => Array.from({ length: groupCount }, (_, index) => `G${index}`),
)

const items = Array.from({ length: total }, (_, index) => {
  const groupIndex = Math.floor(index / groupSize)
  return {
    id: index + 1,
    name: `Row ${index}`,
    groupId: `G${groupIndex}`,
  }
})

const itemStyle: CSSProperties = {
  padding: '0 12px',
  borderBottom: '1px solid #efefef',
  background: '#fff',
}

function itemRender(item: any, index: number) {
  const heights = [30, 42, 54]
  const h = heights[index % heights.length]
  return createNode(Content, () => ({
    text: `${item.name} ·${item.groupId}`,
    style: { ...itemStyle, height: h, lineHeight: `${h}px` },
  }))
}

function renderHeader(groupKey: any, groupItems: any[]) {
  const groupIndex = Number(groupKey.slice(1))
  const heights = [32, 56, 80]
  const h = heights[groupIndex % heights.length]
  return createNode(Content, () => ({
    text: `Group ${groupKey} (size: ${groupItems.length})`,
    style: {
      height: `${h}px`,
      padding: '0 12px',
      fontWeight: `600px`,
      background: 'rgba(250, 250, 250)',
      borderBottom: '1px solid #eaeaea',
    },
  }))
}

const group = {
  key: (item: any) => item.groupId,
  title: renderHeader,
}

function scrollToGroup(groupKey: string) {
  listRef.value?.scrollTo({ groupKey, align: 'top' })
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <div :style="{ display: 'flex', gap: '8px', flexWrap: 'wrap' }">
      <button type="button" @click="scrollToGroup('G0')">
        Scroll to first group
      </button>
      <button type="button" @click="scrollToGroup(`G${groupCount - 1}`)">
        Scroll to last group
      </button>
    </div>
    <div
      :style="{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8px',
        maxHeight: '120px',
        overflow: 'auto',
      }"
    >
      <button
        v-for="groupKey in groupKeys"
        :key="groupKey"
        type="button"
        @click="scrollToGroup(groupKey)"
      >
        Scroll to {{ groupKey }}
      </button>
    </div>
    <Listy
      ref="listRef"
      :height="360"
      :item-height="32"
      :items="items"
      row-key="id"
      sticky
      virtual
      :item-render="itemRender"
      :group="group"
    />
  </div>
</template>
