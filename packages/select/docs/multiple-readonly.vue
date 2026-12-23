<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'
import './assets/index.less'

const options = [
  { value: 'jack', label: 'Jack' },
  { value: 'lucy', label: 'Lucy' },
  { value: 'tom', label: 'Tom' },
]

const value = ref<string[]>(['jack', 'lucy'])
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Multiple Readonly Demo</h2>

    <h3>Disabled</h3>
    <Select
      mode="multiple"
      disabled
      :value="value"
      :style="{ width: '400px' }"
      placeholder="Disabled select"
      :options="options"
    />

    <h3>Input Readonly (dropdown still works)</h3>
    <Select
      mode="multiple"
      :value="value"
      :style="{ width: '400px' }"
      placeholder="Input readonly"
      :show-search="false"
      :options="options"
      @change="value = $event"
    />
  </div>
</template>
