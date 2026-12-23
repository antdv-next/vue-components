<script setup lang="ts">
import createNode from '@v-c/util/dist/createNode'
import { ref } from 'vue'
import Dialog from '../src'
import Counter from './parts/Counter.vue'
import DragBox from './parts/DragBox.vue'
import './assets/index.less'

const open = ref(false)
const custom = ref(true)

function modalRender(node: any) {
  return createNode(DragBox, undefined, { default: () => node })
}
</script>

<template>
  <button type="button" class="open" @click="open = true">
    open
  </button>
  <Dialog :visible="open" title="Drag the frame" :modal-render="custom ? modalRender : undefined" @close="open = false">
    <Counter />
    <label><input v-model="custom" type="checkbox"> modalRender</label>
  </Dialog>
</template>
