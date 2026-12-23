<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const unit = ref('kg')
const prefix = ref<string>()
</script>

<template>
  <button type="button" @click="unit = unit === 'kg' ? 'lb' : 'kg'">
    unit
  </button>
  <button type="button" @click="prefix = prefix ? undefined : '$'">
    prefix
  </button>
  <p>Text: <InputNumber :default-value="1" :prefix="prefix" suffix="S" up-handler="+" down-handler="-" /></p>
  <p>
    Slots:
    <InputNumber :default-value="1">
      <template #suffix>
        <i>{{ unit }}</i>
      </template>
      <template #upHandler>
        <b>x</b>
      </template>
      <template #downHandler>
        <b>v</b>
      </template>
    </InputNumber>
  </p>
</template>
