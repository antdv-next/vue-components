<script setup lang="ts">
import { onMounted, ref } from 'vue'
import Select from '../src'
import './assets/index.less'

const loading = ref(true)
const value = ref<string[]>(['a10'])
const options = ref<any[]>([])

function onChange(val: string[], options: any) {
  console.log('onChange', val, options)
  value.value = val
}

function onSelect(...args: any[]) {
  console.log('onSelect', args)
}

function onFocus() {
  console.log('focus')
}

function onBlur(v: any) {
  console.log('blur', v)
}

function loadData() {
  const newOptions: any[] = []
  for (let i = 10; i < 36; i += 1) {
    newOptions.push({
      key: i.toString(36) + i,
      value: i.toString(36) + i,
      disabled: i === 10,
      title: `中文${i}`,
      label: `中文${i}`,
    })
  }
  loading.value = false
  options.value = newOptions
}

onMounted(() => {
  setTimeout(() => {
    loadData()
  }, 2000)
})
</script>

<template>
  <div :style="{ margin: '20px' }">
    <h2>loading load data</h2>

    <div :style="{ width: '300px' }">
      <Select
        :value="value"
        :style="{ width: '500px' }"
        mode="multiple"
        :loading="loading"
        option-filter-prop="label"
        option-label-prop="label"
        placeholder="please select"
        :token-separators="[' ', ',']"
        :options="options"
        @select="onSelect"
        @change="onChange"
        @focus="onFocus"
        @blur="onBlur"
      />
    </div>
  </div>
</template>
