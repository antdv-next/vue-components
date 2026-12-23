<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const value = ref<number | string | null>(null)
const precision = ref('2')
const decimalSeparator = ref(',')

function onChange(newValue: any) {
  console.log('onChange:', newValue)
  value.value = newValue
}
</script>

<template>
  <div style="margin: 10px">
    <InputNumber
      aria-label="Number input example to demonstration custom precision value"
      style="width: 100px"
      :value="value"
      :precision="Number(precision)"
      :decimal-separator="decimalSeparator"
      @change="onChange"
    />
    <div style="margin-top: 32px">
      <label>precision:<input type="number" :value="precision" @change="precision = ($event.target as HTMLInputElement).value"></label>
      <label>decimalSeparator:<input :value="decimalSeparator" @change="decimalSeparator = ($event.target as HTMLInputElement).value"></label>
    </div>
  </div>
</template>
