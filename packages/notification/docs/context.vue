<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { useNotification } from '../src'
import motion from './motion'
import NoticeText from './parts/NoticeText.vue'

const [{ open }, holder] = useNotification({ motion })
const NOTICE = {
  description: () => createNode(NoticeText, () => ({ text: 'simple show' })),
  onClose() {
    console.log('simple close')
  },
}
function handleClick() {
  open({
    ...NOTICE,
    props: {
      'data-testid': 'my-data-testid',
    },
  })
}
</script>

<template>
  <div>
    <button @click="handleClick">
      simple show
    </button>
    <holder />
  </div>
</template>

<style lang="less">
@import "./index.less";
</style>
