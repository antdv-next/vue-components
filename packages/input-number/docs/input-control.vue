<script setup lang="ts">
import type { ValueType } from '../src'
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const value = ref<ValueType>('aaa')
const lock = ref(false)

function onChange(newValue: any) {
  console.log('Change:', newValue)
}

function onInput(text: string) {
  console.log('Input:', text)
  if (!lock.value) {
    value.value = text
  }
}
</script>

<template>
  <div>
    <InputNumber :value="value" :max="999" @change="onChange" @input="onInput" />

    <button @click="lock = !lock">
      Lock Value ({{ lock }})
    </button>
    <button @click="value = '93'">
      Change Value
    </button>
  </div>
</template>
