<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const value = ref<any>(93)
const text = ref<any>('0.000000001')
const disabled = ref(false)
const readOnly = ref(false)
</script>

<template>
  <button type="button" @click="disabled = !disabled">
    disabled: {{ disabled }}
  </button>
  <button type="button" @click="readOnly = !readOnly">
    readOnly: {{ readOnly }}
  </button>
  <p><InputNumber v-model:value="value" :min="-8" :max="100" :disabled="disabled" :read-only="readOnly" style="width: 100px" /> {{ value }}</p>
  <p>Never changes: <InputNumber :value="5" /></p>
  <p>Strings: <InputNumber v-model:value="text" string-mode step="0.000000001" style="width: 160px" /> {{ text }}</p>
</template>
