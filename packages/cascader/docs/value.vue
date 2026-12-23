<script setup lang="ts">
import type { CascaderProps } from '../src'
import { ref } from 'vue'
import Cascader from '../src'
import { arrayTreeFilter } from './utils'
import './assets/index.less'

const addressOptions = [
  {
    label: '福建',
    value: 'fj',
    children: [
      {
        label: '福州',
        value: 'fuzhou',
        children: [
          {
            label: '马尾',
            value: 'mawei',
          },
        ],
      },
      {
        label: '泉州',
        value: 'quanzhou',
      },
    ],
  },
  {
    label: '浙江',
    value: 'zj',
    children: [
      {
        label: '杭州',
        value: 'hangzhou',
        children: [
          {
            label: '余杭',
            value: 'yuhang',
          },
        ],
      },
    ],
  },
  {
    label: '北京',
    value: 'bj',
    children: [
      {
        label: '朝阳区',
        value: 'chaoyang',
      },
      {
        label: '海淀区',
        value: 'haidian',
      },
    ],
  },
]

const value = ref<string[]>([])

const onChange: CascaderProps['onChange'] = (nextValue) => {
  console.log(nextValue)
  value.value = nextValue as string[]
}

function handleSetValue() {
  value.value = ['bj', 'chaoyang']
}

function getLabel() {
  return arrayTreeFilter(addressOptions, (o, level) => o.value === value.value[level])
    .map(o => o.label)
    .join(', ')
}
</script>

<template>
  <div>
    <button @click="handleSetValue">
      set value to 北京朝阳区
    </button>
    <Cascader :value="value" :options="addressOptions" @change="onChange">
      <input :value="getLabel()" readonly>
    </Cascader>
  </div>
</template>
