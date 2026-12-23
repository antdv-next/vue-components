<script setup lang="ts">
import { ref } from 'vue'
import Steps from '../src'
import { createIconRender } from './icon-render'

const items = ref([
  {
    title: '已完成',
    description:
      '这里是多信息的描述啊描述啊描述啊描述啊哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶',
  },
  {
    title: '进行中',
    description:
      '这里是多信息的描述啊描述啊描述啊描述啊哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶',
  },
  {
    title: '待运行',
    description:
      '这里是多信息的描述啊描述啊描述啊描述啊哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶',
  },
  {
    title: '待运行',
    description:
      '这里是多信息的描述啊描述啊描述啊描述啊哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶哦耶',
  },
])

function addStep() {
  items.value = [
    ...items.value,
    {
      title: '待运行',
      description: '新的节点',
    },
  ]
}

const iconRender = createIconRender()
</script>

<template>
  <div>
    <button type="button" @click="addStep">
      Add new step
    </button>
    <Steps :icon-render="iconRender" :items="items" />
  </div>
</template>
