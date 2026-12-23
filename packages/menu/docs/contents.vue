<script setup lang="ts">
import type { MenuProps, RenderIconInfo } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Menu from '../src'
import Counter from './parts/Counter.vue'

const label = ref('Clicked')
const counter = () => createNode(Counter, () => ({ label: label.value }))
const items: MenuProps['items'] = [
  { key: 'a', label: () => `Label is ${label.value}`, extra: counter },
  { key: 'b', label: 'Icon', itemIcon: ({ isSelected }: RenderIconInfo) => isSelected ? '[x] ' : '[ ] ' },
  { key: 'c', label: counter, children: [{ key: 'd', label: 'Child' }] },
]
</script>

<template>
  <p><input v-model="label" aria-label="Label"></p>
  <Menu mode="inline" :items="items" />
</template>
