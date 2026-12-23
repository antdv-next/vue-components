<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import { useNotification } from '../src'
import motion from './motion'
import Bar from './parts/Bar.vue'
import Counter from './parts/Counter.vue'
import './index.less'

const label = ref('Clicked')
const [api, ContextHolder] = useNotification({ motion, duration: 8, showProgress: true, components: { progress: Bar } })

function open() {
  api.open({
    key: 'content',
    title: () => `The label is "${label.value}"`,
    icon: '!',
    actions: () => createNode(Counter, () => ({ label: label.value })),
    closable: { 'closeIcon': 'x', 'aria-label': 'Close this notice' },
    classNames: { title: 'title' },
    styles: { root: { borderColor: 'tomato' }, icon: { color: 'tomato', fontWeight: 'bold' } },
  })
}
</script>

<template>
  <p>
    <button @click="open">
      Open
    </button>
    <input v-model="label" aria-label="Label">
  </p>
  <ContextHolder />
</template>

<style>
.title {
  text-decoration: underline;
}
</style>
