<script setup lang="ts">
import type { TabsProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { computed, ref } from 'vue'
import Tabs from '../src'
import Note from './parts/Note.vue'
import '../assets/index.less'

const kinds = ['none', 'text', 'component', 'both sides'] as const
const kind = ref<typeof kinds[number]>('text')

const left = () => createNode(Note, () => ({ text: 'left' }))
const right = () => createNode(Note, () => ({ text: 'right' }))

const extra = computed<TabsProps['tabBarExtraContent']>(() => {
  switch (kind.value) {
    case 'text':
      return 'text'
    case 'component':
      return { right }
    case 'both sides':
      return { left, right }
  }
  return undefined
})
const items = [
  { key: '1', label: 'Input', children: () => createNode(Note, () => ({ text: 'first' })) },
  { key: '2', label: 'Another', icon: '★', children: () => createNode(Note, () => ({ text: 'second' })) },
  { key: '3', label: 'Not kept', destroyOnHidden: true, children: () => createNode(Note, () => ({ text: 'third' })) },
]
</script>

<template>
  <p>
    <button v-for="item in kinds" :key="item" type="button" @click="kind = item">
      {{ item }}
    </button>
  </p>
  <div style="max-width: 640px">
    <Tabs :items="items" :tab-bar-extra-content="extra" />
  </div>
</template>
