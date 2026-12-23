<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const value = ref<number | string>(5)

function keyDown(event: KeyboardEvent) {
  if ((event.ctrlKey === true || event.metaKey) && event.keyCode === 90) {
    value.value = 3
  }
}

onMounted(() => document.addEventListener('keydown', keyDown))
onUnmounted(() => document.removeEventListener('keydown', keyDown))

function onChange(nextValue: any) {
  console.log('Change:', nextValue)
  value.value = nextValue
}
</script>

<template>
  <InputNumber style="width: 100px" :value="value" @change="onChange" />{{ value }}<button @click="value = 99">
    Change
  </button>
</template>
