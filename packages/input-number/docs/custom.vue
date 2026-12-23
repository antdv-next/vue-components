<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const disabled = ref(false)
const readOnly = ref(false)
const value = ref<number | string>(5)

function onChange(val: any) {
  console.log('onChange:', val)
  value.value = val
}
</script>

<template>
  <div style="margin: 10px">
    <InputNumber
      aria-label="Number input example that demonstrates custom styling"
      :min="-8"
      :max="10"
      :value="value"
      style="width: 100px"
      :read-only="readOnly"
      :disabled="disabled"
      @change="onChange"
    >
      <template #upHandler>
        <div style="color: blue">
          x
        </div>
      </template>
      <template #downHandler>
        <div style="color: red">
          V
        </div>
      </template>
    </InputNumber>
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
