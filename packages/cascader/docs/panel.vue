<script setup lang="ts">
import { ref } from 'vue'
import Cascader from '../src'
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
const value2 = ref<string[][]>([])
const disabled = ref(false)

function onChange(nextValue: any) {
  console.log('Change:', nextValue)
  value.value = nextValue
}

function onChange2(nextValue: any) {
  console.log('Change:', nextValue)
  value2.value = nextValue
}
</script>

<template>
  <h1>Panel</h1>
  <button @click="value = ['bj', 'haidian']">
    Set Value
  </button>
  <button @click="disabled = !disabled">
    {{ disabled ? 'enable panel' : 'disable panel' }}
  </button>
  <Cascader.Panel
    :value="value"
    :options="addressOptions"
    :disabled="disabled"
    @change="onChange"
  />

  <Cascader.Panel
    checkable
    :value="value2"
    :options="addressOptions"
    :disabled="disabled"
    @change="onChange2"
  />

  <Cascader.Panel :options="addressOptions" :disabled="disabled" direction="rtl" />

  <Cascader.Panel not-found-content="Empty!!!" />
</template>
