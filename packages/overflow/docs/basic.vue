<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { ref } from 'vue'
import Overflow from '../src'
import './assets/index.less'
import './assets/common.less'

interface ItemType {
  value: string | number
  label: string
}

function createData(count: number): ItemType[] {
  const data: ItemType[] = Array.from({ length: count }, (_, index) => ({
    value: index,
    label: `Label ${index}`,
  }))

  return data
}

const itemStyle: CSSProperties = {
  margin: '0 16px 0 8px',
  padding: '4px 8px',
  background: 'rgba(255, 0, 0, 0.2)',
}

const responsive = ref(true)
const data = ref<ItemType[]>(createData(1))
const showPrefix = ref(true)
const showSuffix = ref(true)

function onCountChange(event: Event) {
  data.value = createData(Number((event.target as HTMLSelectElement).value))
}
</script>

<template>
  <div style="padding: 32px">
    <button type="button" @click="responsive = !responsive">
      {{ responsive ? 'Responsive' : 'MaxCount: 6' }}
    </button>

    <button type="button" style="margin-left: 8px" @click="showPrefix = !showPrefix">
      {{ showPrefix ? 'Hide Prefix' : 'Show Prefix' }}
    </button>

    <button type="button" style="margin-left: 8px" @click="showSuffix = !showSuffix">
      {{ showSuffix ? 'Hide Suffix' : 'Show Suffix' }}
    </button>

    <select style="width: 200px; height: 32px" :value="data.length" @change="onCountChange">
      <option v-for="count in [0, 1, 2, 3, 5, 10, 20, 200]" :key="count" :value="count">
        {{ count }}
      </option>
    </select>

    <button @click="data = createData(data.length ? 0 : 1)">
      Trigger
    </button>

    <div style="border: 5px solid green; padding: 8px; max-width: 300px; margin-top: 32px">
      <Overflow :data="data" :max-count="responsive ? 'responsive' : 6">
        <template v-if="showPrefix" #prefix>
          <div
            :style="{
              margin: '0 8px 0 0',
              padding: '4px 8px',
              background: 'rgba(0, 255, 0, 0.3)',
              border: '1px solid green',
            }"
          >
            前缀:
          </div>
        </template>
        <template #item="{ item }">
          <div :style="itemStyle">
            {{ item.label }}
          </div>
        </template>
        <template #rest="{ omittedItems }">
          <div :style="itemStyle">
            +{{ omittedItems.length }}...
          </div>
        </template>
        <template v-if="showSuffix" #suffix>
          <div
            :style="{
              margin: '0 0 0 8px',
              padding: '4px 8px',
              background: 'rgba(0, 0, 255, 0.3)',
              border: '1px solid blue',
            }"
          >
            后缀
          </div>
        </template>
      </Overflow>
    </div>
  </div>
</template>
