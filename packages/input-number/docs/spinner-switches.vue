<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const spinner = ref(true)
const wheel = ref(true)
const controls = ref(true)
</script>

<template>
  <button type="button" @click="spinner = !spinner">
    spinner: {{ spinner }}
  </button>
  <button type="button" @click="wheel = !wheel">
    changeOnWheel: {{ wheel }}
  </button>
  <button type="button" @click="controls = !controls">
    controls: {{ controls }}
  </button>
  <p>Hold a button, or use the wheel while focused</p>
  <InputNumber :mode="spinner ? 'spinner' : 'input'" :controls="controls" :change-on-wheel="wheel" :default-value="33" :min="-99" :max="99" style="width: 120px" />
</template>
