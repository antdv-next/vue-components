<script setup lang="ts">
import { ref } from 'vue'
import Overflow from '../src'

const data = ref(['A', 'B', 'C', 'D'])
const maxCount = ref(2)
const renderItem = (item: string, { index }: { index: number }) => `${index}: ${item}`
const renderRest = (items: string[]) => `and ${items.join(', ')}`
</script>

<template>
  <p>
    <label>maxCount <input v-model.number="maxCount" type="number" min="0" max="5"></label>
    <button @click="data = [...data, String.fromCharCode(65 + data.length)]">
      add
    </button>
  </p>
  <Overflow :data="data" :max-count="maxCount" :render-item="renderItem" :render-rest="renderRest" prefix="Letters" style="gap: 8px" />
</template>
