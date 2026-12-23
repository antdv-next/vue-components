<script setup lang="ts">
import type { CSSProperties } from 'vue'
import { onMounted, ref, watch } from 'vue'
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

const inputStyle: CSSProperties = {
  border: 'none',
  fontSize: '12px',
  margin: 0,
  outline: 'none',
  lineHeight: '20px',
  fontFamily: '-apple-system',
  padding: '0 4px',
}

const options = [0, 1, 2, 3, 5, 10, 20, 200]

const responsive = ref(true)
const inputValue = ref('')
const inputWidth = ref(0)
const data = ref<ItemType[]>(createData(1))

const inputRef = ref<HTMLInputElement>()
const measureRef = ref<HTMLDivElement>()

watch(inputValue, () => {
  inputWidth.value = measureRef.value?.offsetWidth ?? 0
})

onMounted(() => {
  inputRef.value?.focus()
})

function onCountChange(event: Event) {
  const next = Number((event.target as HTMLSelectElement).value)
  data.value = createData(next)
}

function onInput(event: Event) {
  inputValue.value = (event.target as HTMLInputElement).value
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
        <template #item="{ item }">
          <div :style="commonStyle">
            {{ item.label }}
          </div>
        </template>
        <template #rest="{ omittedItems }">
          <div :style="commonStyle">
            +{{ omittedItems.length }}...
          </div>
        </template>
        <template #suffix>
          <div style="position: relative; max-width: 100%">
            <input
              ref="inputRef"
              :value="inputValue"
              :style="{
                ...inputStyle,
                background: 'rgba(0, 0, 0, 0.1)',
                minWidth: '10px',
                maxWidth: '100%',
                width: `${inputWidth}px`,
              }"
              @input="onInput"
            >
            <div
              ref="measureRef"
              :style="{
                ...inputStyle,
                pointerEvents: 'none',
                position: 'absolute',
                left: 0,
                top: '200%',
                whiteSpace: 'pre',
              }"
              v-text="inputValue"
            />
          </div>
        </template>
      </Overflow>
    </div>
  </div>
</template>
