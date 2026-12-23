<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import { useNotification } from '../src'
import motion from './motion'
import Frame from './parts/Frame.vue'
import './index.less'

const box = ref<HTMLElement>()
const [api, ContextHolder] = useNotification({
  motion,
  closable: true,
  duration: false,
  getContainer: () => box.value!,
  renderNotifications: (node, { key }) => createNode(Frame, () => ({ title: String(key) }), { default: () => node }),
})

let count = 0
function open() {
  count += 1
  api.open({ title: `In a frame ${count}` })
}
</script>

<template>
  <p>
    <button @click="open">
      Open in the box
    </button>
    <button @click="api.destroy()">
      Destroy
    </button>
  </p>
  <div ref="box" class="box" />
  <ContextHolder />
</template>

<style>
/* The transform makes it the frame of what is fixed inside */
.box {
  height: 260px;
  border: 1px dashed #999;
  transform: translateX(0);
}
</style>
