<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'
import './assets/index.less'

const options = [
  { value: 'jack', label: 'Jack' },
  { value: 'lucy', label: 'Lucy' },
  { value: 'tom', label: 'Tom' },
  { value: 'jerry', label: 'Jerry' },
  { value: 'john', label: 'John' },
]

const value = ref<string>()

function filterOption(input: string, option: any) {
  return (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
}

function filterSort(optionA: any, optionB: any) {
  return (optionA?.label ?? '').toLowerCase().localeCompare((optionB?.label ?? '').toLowerCase())
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Filter Sort Demo</h2>

    <h3>Default filter (by value)</h3>
    <Select
      show-search
      :value="value"
      :style="{ width: '300px' }"
      placeholder="Search to select"
      option-filter-prop="label"
      :options="options"
      @change="value = $event"
    />

    <h3>Custom filter</h3>
    <Select
      show-search
      :style="{ width: '300px' }"
      placeholder="Custom filter"
      :filter-option="filterOption"
      :options="options"
    />

    <h3>Filter with sort</h3>
    <Select
      show-search
      :style="{ width: '300px' }"
      placeholder="Filter with sort"
      option-filter-prop="label"
      :filter-sort="filterSort"
      :options="options"
    />
  </div>
</template>
