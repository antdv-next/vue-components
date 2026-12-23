<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { ref } from 'vue'
import Overflow from '../src'

interface ItemType {
  value: number
  label: string
}

function createData(count: number): ItemType[] {
  return Array.from({ length: count }, (_, index) => ({
    value: index,
    label: `Label ${index}`,
  }))
}

const commonStyle: CSSProperties = {
  margin: '0 16px 0 8px',
  padding: '4px 8px',
  background: 'rgba(255, 0, 0, 0.2)',
}

const options = [0, 1, 2, 3, 5, 10, 20, 200]

const responsive = ref(true)
const data = ref<ItemType[]>(createData(1))

function onCountChange(event: Event) {
  const next = Number((event.target as HTMLSelectElement).value)
  data.value = createData(next)
}
</script>

<template>
  <div style="padding: 32px">
    <button type="button" @click="responsive = !responsive">
      {{ responsive ? 'Responsive' : 'MaxCount: 6' }}
    </button>

    <select style="width: 200px; height: 32px; margin-left: 8px" :value="String(data.length)" @change="onCountChange">
      <option v-for="option in options" :key="option" :value="option">
        {{ option }}
      </option>
    </select>

    <div style="border: 5px solid green; padding: 8px; max-width: 300px; margin-top: 32px">
      <Overflow :data="data" :max-count="responsive ? 'responsive' : 6">
        <template #rawItem="{ item }">
          <Overflow.Item component="span">
            <div :style="commonStyle">
              {{ item.label }}
            </div>
          </Overflow.Item>
        </template>
        <template #rest="{ omittedItems }">
          <div :style="commonStyle">
            +{{ omittedItems.length }}...
          </div>
        </template>
      </Overflow>
    </div>
  </div>
</template>
