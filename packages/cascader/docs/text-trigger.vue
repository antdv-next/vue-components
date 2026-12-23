<script setup lang="ts">
import type { CascaderProps } from '../src'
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

const inputValue = ref('')

const onChange: CascaderProps['onChange'] = (value, selectedOptions) => {
  console.log(value, selectedOptions)
  inputValue.value = selectedOptions.map(o => o.label).join(', ')
}
</script>

<template>
  <span>
    {{ inputValue }}<Cascader :options="addressOptions" @change="onChange">
      <a href="#">切换地区</a>
    </Cascader>
  </span>
</template>
