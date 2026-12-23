<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import Cascader from '../src'
import TitledLabel from './parts/TitledLabel.vue'
import './assets/index.less'

const addressOptions = [
  {
    label: '福建',
    title: '福建-fj',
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
    title: '浙江-zj',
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
    title: '北京-bj',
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

function optionRender(option: any) {
  return createNode(TitledLabel, () => ({ title: option.title, label: option.label }))
}
</script>

<template>
  <div>
    <Cascader :options="addressOptions" :option-render="optionRender" />
  </div>
</template>
