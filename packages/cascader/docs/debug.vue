<script setup lang="ts">
import type { CascaderProps } from '../src'
import type { Option2 } from './utils'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Cascader from '../src'
import SpanLabel from './parts/SpanLabel.vue'
import './assets/index.less'

const addressOptions: Option2[] = [
  {
    label: () => createNode(SpanLabel, () => ({ text: '空孩子' })),
    value: 'empty',
    children: [],
  },
  {
    label: '福建',
    value: 'fj',
    title: '测试标题',
    children: [
      {
        label: '福州',
        value: 'fuzhou',
        disabled: true,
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
            label: '禁用',
            value: 'disabled',
            disabled: true,
          },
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
        disabled: true,
      },
      {
        label: 'TEST',
        value: 'test',
      },
    ],
  },
  {
    label: '顶层禁用',
    value: 'disabled',
    disabled: true,
    children: [
      {
        label: '看不见',
        value: 'invisible',
      },
    ],
  },
]

const multiple = ref(true)

const onChange: CascaderProps['onChange'] = (value, selectedOptions) => {
  console.log('[DEBUG] onChange - value:', value)
  console.log('[DEBUG] onChange - selectedOptions:', selectedOptions)
}
</script>

<template>
  <label><input type="checkbox" :checked="multiple" @change="multiple = !multiple">Multiple</label>
  <Cascader
    v-if="multiple"
    :style="{ width: '200px' }"
    checkable
    :default-value="[['fj'], ['fuzhou']]"
    show-search
  />
  <Cascader
    v-else
    :style="{ width: '200px' }"
    :options="addressOptions"
    :checkable="false"
    allow-clear
    :default-value="['fj', 'fuzhou']"
    show-search
    @change="onChange"
  />
</template>
