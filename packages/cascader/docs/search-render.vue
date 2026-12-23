<script setup lang="ts">
import type { Address } from './parts/options'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Cascader from '../src'
import Highlight from './parts/Highlight.vue'
import { getOptions } from './parts/options'
import './assets/index.less'

const options = getOptions()
const value = ref<string[]>()

const showSearch = {
  limit: 20,
  filter: (search: string, path: Address[]) => path.some(option => option.label.toLowerCase().includes(search.toLowerCase())),
  render: (search: string, path: Address[]) => createNode(Highlight, () => ({ search, labels: path.map(option => option.label) })),
  sort: (a: Address[], b: Address[]) => a.length - b.length,
}
</script>

<template>
  <p>
    <Cascader
      :value="value"
      :options="options"
      :show-search="showSearch as any"
      placeholder="Type a city"
      not-found-content="Nothing"
      :style="{ width: '320px' }"
      @change="(next: any) => value = next"
    />
  </p>
  <p>value: {{ value }}</p>
</template>
