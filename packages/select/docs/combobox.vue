<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import RedText from './parts/RedText.vue'
import './assets/index.less'

const numbers = ['1', '2', '3'].map(i => ({ value: i, label: i }))
const names = [
  { value: 'jack', label: () => createNode(RedText, () => ({ text: 'jack' })) },
  { value: 'lucy', label: 'lucy' },
  { value: 'disabled', disabled: true, label: 'disabled' },
  { value: 'yiminghe', label: 'yiminghe' },
  { value: '竹林星光', label: '竹林星光' },
]

const disabled = ref(false)
const value = ref('')
const asyncOptions = ref<{ value: string }[]>([])

let timeoutId: ReturnType<typeof setTimeout> | undefined

function onActive(val: any) {
  console.log('onActive', val)
}

function onChange(val: any, option: any) {
  console.log('onChange', val, option)
  value.value = val
}

function onKeyDown(e: KeyboardEvent) {
  if (e.keyCode === 13) {
    console.log('onEnter', value.value)
  }
}

function onSelect(v: any, option: any) {
  console.log('onSelect', v, option)
}

function onSearch(text: string) {
  console.log('onSearch:', text)
}

function onFocus() {
  console.log('focus')
}

function onBlur() {
  console.log('blur')
}

function onAsyncChange(val: any) {
  if (timeoutId) {
    clearTimeout(timeoutId)
  }

  asyncOptions.value = []

  timeoutId = setTimeout(() => {
    asyncOptions.value = [{ value: val }, { value: `${val}-${val}` }]
  }, 1000)
}

function toggleDisabled() {
  disabled.value = !disabled.value
}

function reset() {
  value.value = ''
}

function filterOption(inputValue: string, option: any) {
  if (!inputValue) {
    return true
  }
  return (option.value as string).includes(inputValue)
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>combobox</h2>
    <p>
      <button type="button" @click="toggleDisabled">
        toggle disabled
      </button>
      <button type="button" @click="reset">
        reset
      </button>
    </p>

    <Select
      :value="value"
      mode="combobox"
      :filter-option="filterOption"
      :options="numbers"
      @change="onChange"
      @active="onActive"
    />

    <div>
      <Select
        :disabled="disabled"
        :style="{ width: '500px' }"
        not-found-content=""
        allow-clear
        placeholder="please input, max len: 10"
        :value="value"
        :max-length="10"
        mode="combobox"
        backfill
        :options="names"
        @change="onChange"
        @select="onSelect"
        @search="onSearch"
        @input-key-down="onKeyDown"
        @focus="onFocus"
        @blur="onBlur"
      />

      <h3>Async Input Element</h3>
      <Select
        mode="combobox"
        :not-found-content="null"
        :style="{ width: '200px' }"
        :options="asyncOptions"
        @change="onAsyncChange"
      />
    </div>
  </div>
</template>
