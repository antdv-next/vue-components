<script setup lang="ts">
import type { CollapseProps } from '../src'
import { ref } from 'vue'
import Collapse from '../src'

const items: CollapseProps['items'] = [
  { key: 1, label: 'First', children: 'Enter and Space toggle a focused header, too.' },
  { key: 2, label: 'Second', extra: 'Extra', children: 'The content of the second panel' },
  { key: 3, label: 'Disabled', children: 'Hidden', collapsible: 'disabled' },
]
const accordion = ref(false)
const collapsible = ref<CollapseProps['collapsible'] | ''>('')
const activeKey = ref<CollapseProps['activeKey']>(['1'])
</script>

<template>
  <p>
    <label><input v-model="accordion" type="checkbox"> accordion</label>
    <select v-model="collapsible" aria-label="collapsible">
      <option value="">
        default
      </option>
      <option>header</option>
      <option>icon</option>
      <option>disabled</option>
    </select>
    <button @click="activeKey = ['1', '2']">
      Open 1 and 2
    </button>
    <output>{{ activeKey }}</output>
  </p>
  <Collapse
    :items="items"
    :accordion="accordion"
    :collapsible="collapsible || undefined"
    :active-key="activeKey"
    @change="keys => activeKey = keys"
  />
</template>
