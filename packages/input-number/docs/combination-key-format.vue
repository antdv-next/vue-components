<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const formatWithCommas = (num: number | string) => num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')

const disabled = ref(false)
const readOnly = ref(false)
const value = ref<number | string>(50000)

const format = (num: any) => `$ ${formatWithCommas(num)} boeing737`

function parser(num: string | undefined) {
  const cells = num!.toString().split(' ')
  if (!cells[1]) {
    return num!
  }
  const parsed = cells[1].replace(/,*/g, '')
  return parsed
}

function onChange(val: any) {
  console.log('onChange:', val)
  value.value = val
}
</script>

<template>
  <div style="margin: 10px">
    <p>
      When number is validate in range, keep formatting. Else will flush when blur.
    </p>

    <InputNumber
      aria-label="Number input example that demonstrates combination key format"
      :min="-8000"
      :max="10000000"
      :value="value"
      style="width: 200px"
      :read-only="readOnly"
      :disabled="disabled"
      :autofocus="false"
      :step="100"
      :formatter="format"
      :parser="parser"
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
