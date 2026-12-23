<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const max = ref(10)
const precision = ref<number | undefined>(2)
</script>

<template>
  <button type="button" @click="max = max === 10 ? 5 : 10">
    max: {{ max }}
  </button>
  <button type="button" @click="precision = precision === 2 ? undefined : 2">
    precision: {{ precision }}
  </button>
  <p>Red while out of range, corrected on blur: <InputNumber :default-value="8" :min="0" :max="max" /></p>
  <p>Kept on blur: <InputNumber :default-value="8" :min="0" :max="max" :change-on-blur="false" /></p>
  <p><InputNumber :default-value="1.5" :precision="precision" decimal-separator="," :step="0.1" /></p>
</template>
