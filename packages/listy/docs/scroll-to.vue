<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { ListyScrollToConfig, ScrollAlign } from '../src/interface'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Listy from '../src'
import Content from './parts/Content.vue'

const GROUP_SIZE = 15
const GROUP_COUNT = 6

const items = Array.from(
  { length: GROUP_SIZE * GROUP_COUNT },
  (_, index) => ({
    id: index,
    name: `Item ${index}`,
    group: `Group ${Math.floor(index / GROUP_SIZE)}`,
  }),
)

const GROUP_KEYS = Array.from({ length: GROUP_COUNT }, (_, i) => `Group ${i}`)

const controlRow: CSSProperties = {
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: '8px',
}

const labelStyle: CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: '4px' }

const listRef = ref<any>(null)
const virtual = ref(true)
const align = ref<ScrollAlign>('top')
const offset = ref(0)
const itemKey = ref(50)
const groupKey = ref('Group 3')
const lastConfig = ref<ListyScrollToConfig | undefined>()

function run(config: ListyScrollToConfig) {
  lastConfig.value = config
  listRef.value?.scrollTo(config)
}

const toNumber = (e: Event) => Number((e.target as HTMLInputElement).value) || 0

function itemRender(item: any, index: number) {
  const height = 40 + (index % 3) * 16
  return createNode(Content, () => ({
    text: item.name,
    style: {
      padding: '0 16px',
      height: `${height}px`,
      lineHeight: `${height}px`,
      borderBottom: '1px solid #f0f0f0',
      background: '#fff',
    },
  }))
}

const group = {
  key: (item: any) => item.group,
  title: (key: any, groupItems: any[]) => createNode(Content, () => ({
    text: `${key} ·${groupItems.length} items`,
    style: {
      padding: '10px 16px',
      fontWeight: 600,
      background: '#e6f4ff',
      borderBottom: '1px solid #91caff',
    },
  })),
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <div :style="controlRow">
      <label :style="labelStyle">
        <input v-model="virtual" type="checkbox">
        virtual
      </label>

      <label :style="labelStyle">
        align
        <select v-model="align">
          <option value="top">top</option>
          <option value="bottom">bottom</option>
          <option value="auto">auto</option>
        </select>
      </label>

      <label :style="labelStyle">
        offset
        <input type="number" :value="offset" :style="{ width: '64px' }" @change="offset = toNumber($event)">
      </label>
    </div>

    <!-- number | { top } — absolute pixel scroll -->
    <div :style="controlRow">
      <button type="button" @click="run(0)">
        scrollTo(0)
      </button>
      <button type="button" @click="run(400)">
        scrollTo(400)
      </button>
      <button type="button" @click="run({ top: 200 })">
        scrollTo({ top: 200 })
      </button>
    </div>

    <!-- { key, align, offset } — scroll to an item -->
    <div :style="controlRow">
      <label :style="labelStyle">
        key
        <input type="number" :value="itemKey" :style="{ width: '64px' }" @change="itemKey = toNumber($event)">
      </label>
      <button type="button" @click="run({ key: itemKey, align, offset })">
        scrollTo item
      </button>

      <!-- { groupKey, align, offset } — scroll to a group header -->
      <label :style="labelStyle">
        group
        <select v-model="groupKey">
          <option v-for="key in GROUP_KEYS" :key="key" :value="key">{{ key }}</option>
        </select>
      </label>
      <button type="button" @click="run({ groupKey, align, offset })">
        scrollTo group
      </button>
    </div>

    <div>
      last config: <code>{{ lastConfig === undefined ? '—' : JSON.stringify(lastConfig) }}</code>
    </div>

    <Listy
      :key="virtual ? 'virtual' : 'raw'"
      ref="listRef"
      :virtual="virtual"
      :height="360"
      :item-height="40"
      :items="items"
      row-key="id"
      sticky
      :item-render="itemRender"
      :group="group"
    />
  </div>
</template>
