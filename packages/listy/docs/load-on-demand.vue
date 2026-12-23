<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ListyRef } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Content from './parts/Content.vue'

interface RowItem {
  id: number
  name: string
}

const BATCH_SIZE = 30
const LOAD_DELAY = 500

function createBatch(startId: number, count: number): RowItem[] {
  return Array.from({ length: count }, (_, index) => {
    const id = startId + index
    return {
      id,
      name: `Row ${id}`,
    }
  })
}

const listRef = ref<ListyRef | null>(null)
const nextIdRef = ref(BATCH_SIZE + 1)

const items = ref<RowItem[]>(createBatch(1, BATCH_SIZE))
const loading = ref(false)

function loadMore() {
  if (loading.value) {
    return
  }

  loading.value = true

  window.setTimeout(() => {
    const nextItems = createBatch(nextIdRef.value, BATCH_SIZE)
    nextIdRef.value += nextItems.length
    items.value = [...items.value, ...nextItems]

    loading.value = false
  }, LOAD_DELAY)
}

const itemStyle: CSSProperties = {
  padding: '0 12px',
  height: '32px',
  lineHeight: '32px',
  borderBottom: '1px solid #efefef',
  background: '#fff',
}

const itemRender = (item: any) => createNode(Content, () => ({ text: item.name, style: itemStyle }))

function scrollToLatest() {
  const lastItem = items.value[items.value.length - 1]
  if (!lastItem) {
    return
  }
  listRef.value?.scrollTo({ key: lastItem.id, align: 'bottom' })
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <Listy
      ref="listRef"
      :height="560"
      :item-height="32"
      :items="items"
      row-key="id"
      :item-render="itemRender"
    />

    <div :style="{ display: 'flex', alignItems: 'center', gap: '8px' }">
      <button :disabled="loading" @click="loadMore">
        {{ loading ? 'Loading…' : 'Load More' }}
      </button>
      <button @click="scrollToLatest">
        Scroll To Latest
      </button>
      <span>Count:{{ items.length }}</span>
    </div>
  </div>
</template>
