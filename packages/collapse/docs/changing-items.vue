<script setup lang="ts">
import type { CollapseProps } from '../src'
import { shallowRef } from 'vue'
import Collapse from '../src'

let count = 2
const items = shallowRef<CollapseProps['items']>([
  { key: '1', label: 'Panel 1', children: 'Content 1' },
  { key: '2', label: 'Panel 2', children: 'Content 2' },
])

function add() {
  count += 1
  items.value = [{ key: String(count), label: `Panel ${count}`, children: `Content ${count}`, forceRender: true }, ...items.value!]
}
</script>

<template>
  <p>
    <button @click="add">
      Add at the top
    </button>
    <button @click="items = items!.slice(1)">
      Remove the first
    </button>
    <button @click="items = [...items!].reverse()">
      Reverse
    </button>
  </p>
  <Collapse :items="items" default-active-key="1" />
</template>
