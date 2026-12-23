<script setup lang="ts">
import { ref } from 'vue'
import Listy from '../src'

const virtual = ref(true)
const count = ref(24)

const allItems = Array.from({ length: 40 }, (_, id) => ({ id, group: ['Frontend', 'Backend', 'Mobile', 'Design', 'Tests'][id >> 3] }))

const group = { key: (item: any) => item.group, title: (key: any) => key }
const itemRender = (item: any) => `Task ${item.id}`

const classNames = { root: 'demo-root', groupHeader: 'demo-header', item: 'demo-item' }
const styles = {
  root: { border: '1px solid #e5e7eb' },
  groupHeader: { padding: '10px 16px', color: '#fff', background: '#6366f1' },
  item: { padding: '0 16px', lineHeight: '40px' },
}
</script>

<template>
  <p>
    <label><input v-model="virtual" type="checkbox"> virtual</label>
    <button @click="count = count === 24 ? 40 : 24">
      {{ count }} items
    </button>
  </p>
  <Listy
    :items="allItems.slice(0, count)"
    row-key="id"
    :height="320"
    :item-height="40"
    :virtual="virtual"
    sticky
    :group="group"
    :item-render="itemRender"
    :class-names="classNames"
    :styles="styles"
  />
</template>
