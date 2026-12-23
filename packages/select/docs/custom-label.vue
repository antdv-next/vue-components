<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import CountryLabel from './parts/CountryLabel.vue'
import './assets/index.less'

const value = ref<string[]>(['jack'])

const options = [
  {
    value: 'jack',
    label: () => createNode(CountryLabel, () => ({ name: 'Jack', country: 'China', flag: '🇨🇳' })),
    desc: 'Jack is from China',
  },
  {
    value: 'lucy',
    label: () => createNode(CountryLabel, () => ({ name: 'Lucy', country: 'USA', flag: '🇺🇸' })),
    desc: 'Lucy is from USA',
  },
  {
    value: 'tom',
    label: () => createNode(CountryLabel, () => ({ name: 'Tom', country: 'UK', flag: '🇬🇧' })),
    desc: 'Tom is from UK',
  },
]
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Custom Label Demo</h2>

    <Select
      mode="multiple"
      :value="value"
      :style="{ width: '400px' }"
      placeholder="Select with custom label"
      option-label-prop="label"
      :options="options"
      @change="value = $event"
    />
  </div>
</template>
