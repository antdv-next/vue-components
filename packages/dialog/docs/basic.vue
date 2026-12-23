<script setup lang="ts">
import { ref } from 'vue'
import Dialog from '../src'
import './assets/index.less'

const open = ref(false)
const wide = ref(false)
const closeText = ref(false)
const mousePosition = ref<{ x: number, y: number } | null>(null)

function show(e: MouseEvent) {
  mousePosition.value = { x: e.pageX, y: e.pageY }
  open.value = true
}
</script>

<template>
  <button type="button" class="open" @click="show">
    open
  </button>
  <Dialog
    :visible="open"
    animation="zoom"
    mask-animation="fade"
    :mouse-position="mousePosition"
    :title="wide ? 'Wide' : 'Narrow'"
    footer="Footer"
    :width="wide ? 600 : 400"
    :close-icon="closeText ? 'close' : undefined"
    @close="open = false"
  >
    <label><input v-model="wide" type="checkbox"> wide</label>
    <label><input v-model="closeText" type="checkbox"> text as close icon</label>
  </Dialog>
</template>
