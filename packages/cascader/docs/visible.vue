<script setup lang="ts">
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
const open = ref(false)

function getLabel() {
  return arrayTreeFilter(addressOptions, (o, level) => o.value === value.value[level])
    .map(o => o.label)
    .join(', ')
}
</script>

<template>
  <Cascader
    :open="open"
    :value="value"
    :options="addressOptions"
    @popup-visible-change="(nextOpen) => open = nextOpen"
    @change="(nextValue: any) => value = nextValue"
  >
    <input :value="getLabel()" readonly>
  </Cascader>
</template>
