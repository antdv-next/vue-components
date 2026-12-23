<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Select from '../src'
import PersonOption from './parts/PersonOption.vue'
import './assets/index.less'

const value = ref<string>()

const options = [
  { value: 'jack', label: 'Jack', age: 20, email: 'jack@example.com' },
  { value: 'lucy', label: 'Lucy', age: 25, email: 'lucy@example.com' },
  { value: 'tom', label: 'Tom', age: 30, email: 'tom@example.com' },
]

function optionRender(option: any) {
  return createNode(PersonOption, () => ({
    label: option.data.label,
    age: option.data.age,
    email: option.data.email,
  }))
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Option Render Demo</h2>

    <Select
      :value="value"
      :style="{ width: '400px' }"
      placeholder="Select with custom option render"
      :option-render="optionRender"
      :options="options"
      @change="value = $event"
    />
  </div>
</template>
