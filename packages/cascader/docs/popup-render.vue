<script setup lang="ts">
import type { CascaderProps } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Cascader from '../src'
import PopupWithNote from './parts/PopupWithNote.vue'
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
        disabled: true,
      },
    ],
  },
]

const inputValue = ref('')

const onChange: CascaderProps['onChange'] = (value, selectedOptions) => {
  console.log(value, selectedOptions)
  inputValue.value = selectedOptions.map(o => o.label).join(', ')
}

const popupRender: CascaderProps['popupRender'] = menus => createNode(PopupWithNote, () => ({}), { default: () => menus })
</script>

<template>
  <Cascader :options="addressOptions" :popup-render="popupRender" @change="onChange">
    <input placeholder="please select address" :value="inputValue" readonly>
  </Cascader>
</template>
