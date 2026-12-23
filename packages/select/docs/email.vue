<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'
import './assets/index.less'

const value = ref<string>('')
const options = ref<{ value: string }[]>([])

function onSearch(text: string) {
  let newOptions: { value: string }[] = []
  if (!text || text.includes('@')) {
    newOptions = []
  }
  else {
    newOptions = ['gmail.com', '163.com', 'qq.com'].map(domain => ({
      value: `${text}@${domain}`,
    }))
  }
  options.value = newOptions
}
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>Email Suggest Demo</h2>

    <Select
      mode="combobox"
      :value="value"
      :style="{ width: '300px' }"
      placeholder="Enter email"
      :filter-option="false"
      :options="options"
      @search="onSearch"
      @change="value = $event"
    />
  </div>
</template>
