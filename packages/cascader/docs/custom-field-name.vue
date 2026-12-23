<script setup lang="ts">
import type { CascaderProps } from '../src'
import type { Option } from './utils'
import { ref } from 'vue'
import Cascader from '../src'
import './assets/index.less'

const addressOptions: Option[] = [
  {
    name: '福建',
    code: 'fj',
    nodes: [
      {
        name: '福州',
        code: 'fuzhou',
        nodes: [
          {
            name: '马尾',
            code: 'mawei',
          },
        ],
      },
      {
        name: '泉州',
        code: 'quanzhou',
      },
    ],
  },
  {
    name: '浙江',
    code: 'zj',
    nodes: [
      {
        name: '杭州',
        code: 'hangzhou',
        nodes: [
          {
            name: '余杭',
            code: 'yuhang',
          },
        ],
      },
    ],
  },
  {
    name: '北京',
    code: 'bj',
    nodes: [
      {
        name: '朝阳区',
        code: 'chaoyang',
      },
      {
        name: '海淀区',
        code: 'haidian',
        disabled: true,
      },
    ],
  },
]

const inputValue = ref('')

const onChange: CascaderProps['onChange'] = (value, selectedOptions) => {
  console.log(value, selectedOptions)
  inputValue.value = selectedOptions.map(o => o.name).join(', ')
}
</script>

<template>
  <Cascader
    :options="addressOptions"
    :field-names="{ label: 'name', value: 'code', children: 'nodes' }"
    @change="onChange"
  >
    <input placeholder="please select address" :value="inputValue" readonly>
  </Cascader>
</template>
