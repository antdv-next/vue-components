<script setup lang="ts">
import type { CollapseProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Collapse from '../src'
import Counter from './parts/Counter.vue'

const label = ref('Clicked')
const counter = () => createNode(Counter, () => ({ label: label.value }))
const items: CollapseProps['items'] = [
  { label: 'With a button', extra: counter, children: counter },
  { label: () => `Label is ${label.value}`, children: 'Opening this keeps the counts above.' },
]
</script>

<template>
  <p><input v-model="label" aria-label="Label"></p>
  <Collapse
    :items="items"
    default-active-key="0"
    :class-names="{ title: 'title' }"
    :styles="{ body: { padding: '12px 0' } }"
  />
</template>

<style>
.title {
  font-weight: bold;
}
</style>
