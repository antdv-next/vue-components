<script setup lang="ts">
import type { CascaderProps } from '../src'
import { ref } from 'vue'
import Cascader from '../src'
import './assets/index.less'

const addressOptions = [
  {
    label: '福建',
    isLeaf: false,
    value: 'fj',
  },
  {
    label: '浙江',
    isLeaf: false,
    value: 'zj',
  },
]

const inputValue = ref('')
const options = ref(addressOptions)

const onChange: CascaderProps['onChange'] = (value, selectedOptions) => {
  console.log('OnChange:', value, selectedOptions)
  inputValue.value = selectedOptions.map(o => o.label).join(', ')
}

const loadData: CascaderProps['loadData'] = (selectedOptions) => {
  console.log('onLoad:', selectedOptions)
  const targetOption = selectedOptions[selectedOptions.length - 1]
  targetOption.loading = true
  setTimeout(() => {
    targetOption.loading = false
    targetOption.children = [
      {
        label: `${targetOption.label}动态加载1`,
        value: 'dynamic1',
        isLeaf: false,
      },
      {
        label: `${targetOption.label}动态加载2`,
        value: 'dynamic2',
      },
    ]
    options.value = [...options.value]
  }, 500)
}
</script>

<template>
  <Cascader
    :options="options"
    :load-data="loadData"
    loading-icon="💽"
    change-on-select
    @change="onChange"
  >
    <input :value="inputValue" readonly>
  </Cascader>
</template>
