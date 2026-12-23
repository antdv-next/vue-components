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

const value = ref<string[]>(['jack', 'lucy'])
const value2 = ref<string[]>([])
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Multiple with MaxCount Demo</h2>

    <h3>MaxCount = 3</h3>
    <Select
      mode="multiple"
      :value="value"
      :style="{ width: '400px' }"
      placeholder="Max 3 items"
      :max-count="3"
      :options="options"
      @change="value = $event"
    />

    <p>Selected:{{ value.join(', ') }}</p>
    <Select
      mode="tags"
      :value="value2"
      :style="{ width: '400px' }"
      placeholder="Max 3 items, panel open is false"
      :max-count="3"
      :open="false"
      @change="value2 = $event"
    />
  </div>
</template>
