<script setup lang="ts">
import type { CSSProperties } from 'vue'
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Listy from '../src'
import Content from './parts/Content.vue'

const direction = ref<'ltr' | 'rtl'>('rtl')
const virtual = ref(true)

const groupSize = 10
const total = 120
const items = Array.from({ length: total }, (_, index) => ({
  id: index + 1,
  index,
  groupIndex: Math.floor(index / groupSize),
}))

const itemStyle: CSSProperties = {
  padding: '0 12px',
  height: '32px',
  lineHeight: '32px',
  borderBottom: '1px solid #efefef',
  background: '#fff',
}

const rtl = computed(() => direction.value === 'rtl')

function itemRender(item: any) {
  return createNode(Content, () => ({
    text: rtl.value ? `العنصر ${item.index}` : `Item ${item.index}`,
    style: itemStyle,
  }))
}

const group = {
  key: (item: any) => item.groupIndex,
  title: (groupKey: any) => createNode(Content, () => ({
    text: rtl.value ? `مجموعة ${groupKey}` : `Group ${groupKey}`,
    style: {
      height: '40px',
      lineHeight: '40px',
      padding: '0 12px',
      fontWeight: 600,
      background: '#f5f5f5',
    },
  })),
}
</script>

<template>
  <div :style="{ display: 'flex', flexDirection: 'column', gap: '12px' }">
    <div :style="{ display: 'flex', gap: '8px' }">
      <button type="button" @click="direction = direction === 'rtl' ? 'ltr' : 'rtl'">
        direction: {{ direction }}
      </button>
      <button type="button" @click="virtual = !virtual">
        virtual: {{ virtual }}
      </button>
    </div>
    <Listy
      :height="320"
      :item-height="32"
      :items="items"
      :virtual="virtual"
      :direction="direction"
      row-key="id"
      sticky
      :group="group"
      :item-render="itemRender"
    />
  </div>
</template>
