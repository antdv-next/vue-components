<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const value = ref(5)
const min = ref(0)
const max = ref(10)

function onChange(val: any) {
  console.warn('onChange:', val, typeof val)
  value.value = val
}

function handleChangeMinMax() {
  min.value = 5
  max.value = 6
}
</script>

<template>
  <div style="margin: 10px">
    <h3>Controlled</h3>
    <InputNumber
      aria-label="Simple number input example"
      :min="min"
      :max="max"
      style="width: 100px"
      :value="value"
      @change="onChange"
    />
    <p>
      <button type="button" @click="handleChangeMinMax">
        toggle
      </button>
    </p>
  </div>
</template>
