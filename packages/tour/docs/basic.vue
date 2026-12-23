<script setup lang="ts">
import type { TourStepInfo } from '../src'
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Tour from '../src'
import Description from './parts/Description.vue'
import './assets/basic.less'

const createBtnRef = ref<HTMLButtonElement | null>(null)
const updateBtnRef = ref<HTMLButtonElement | null>(null)
const deleteBtnRef = ref<HTMLButtonElement | null>(null)

const description = (text: string) => () => createNode(Description, () => ({ text }))

const steps: TourStepInfo[] = [
  {
    title: '创建',
    description: '创建一条数据',
    target: () => createBtnRef.value,
    mask: true,
  },
  {
    title: '更新',
    description: description('更新一条数据'),
    target: () => updateBtnRef.value,
  },
  {
    title: '更新（无阴影）',
    description: description('更新一条数据'),
    mask: false,
    target: () => updateBtnRef.value,
  },
  {
    title: '删除',
    description: description('危险操作：删除一条数据'),
    target: () => deleteBtnRef.value,
    mask: true,
    style: { color: 'red' },
  },
]
</script>

<template>
  <div style="margin: 20px 20px 20px 250px">
    <div>
      <button ref="createBtnRef" class="ant-target" style="margin-left: 100px">
        Create
      </button>
      <div style="height: 200px" />
      <button ref="updateBtnRef" class="ant-target">
        Update
      </button>
      <button ref="deleteBtnRef" class="ant-target">
        Delete
      </button>
    </div>
    <div style="height: 200px" />
    <Tour :default-current="2" :steps="steps" />
  </div>
</template>
