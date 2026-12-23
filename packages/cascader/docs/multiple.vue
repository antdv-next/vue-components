<script setup lang="ts">
import type { CascaderProps } from '../src'
import type { Option2 } from './utils'
import { ref } from 'vue'
import Cascader from '../src'
import './assets/index.less'

const { SHOW_CHILD } = Cascader

const optionLists = [
  {
    value: 'zhejiang',
    label: 'Zhejiang',
    isLeaf: false,
    disableCheckbox: true,
  },
  {
    value: 'jiangsu',
    label: 'Jiangsu',
    isLeaf: false,
    disableCheckbox: false,
  },
]

const options = ref(optionLists)
const value = ref<string[][]>([])

const onChange: CascaderProps<Option2, 'value', true>['onChange'] = (nextValue, selectedOptions) => {
  console.log(nextValue, selectedOptions)
  value.value = nextValue as string[][]
}

const loadData: CascaderProps['loadData'] = (selectedOptions) => {
  const targetOption = selectedOptions[selectedOptions.length - 1]
  targetOption.loading = true

  setTimeout(() => {
    targetOption.loading = false
    targetOption.children = [
      {
        label: `${targetOption.label} Dynamic 1`,
        value: 'dynamic1',
        disableCheckbox: false,
      },
      {
        label: `${targetOption.label} Dynamic 2`,
        value: 'dynamic2',
        disableCheckbox: true,
      },
    ]
    options.value = [...options.value]
  }, 1000)
}
</script>

<template>
  <Cascader
    checkable
    :options="options"
    :show-checked-strategy="SHOW_CHILD"
    :load-data="loadData"
    :value="value"
    change-on-select
    @change="onChange"
  />
</template>
