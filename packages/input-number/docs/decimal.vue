<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const disabled = ref(false)
const readOnly = ref(false)
const value = ref<number | string>(99)

function onChange(v: any) {
  console.log('onChange:', v)
  value.value = v
}
</script>

<template>
  <div style="margin: 10px">
    <p>Value Range is [-8, 10], initialValue is out of range.</p>
    <InputNumber
      aria-label="Number input example that demonstrates using decimal values"
      :min="-8"
      :max="10"
      :step="0.1"
      :value="value"
      style="width: 100px"
      :read-only="readOnly"
      :disabled="disabled"
      @change="onChange"
    />
    <p>
      <button type="button" @click="disabled = !disabled">
        toggle Disabled
      </button>
      <button type="button" @click="readOnly = !readOnly">
        toggle readOnly
      </button>
    </p>
  </div>
</template>
