<script setup lang="ts">
import { shallowRef } from 'vue'
import InputNumber from '../../src'

defineProps<{ show: boolean, unit?: string }>()

const value = shallowRef<any>(1)
const input = shallowRef()
defineExpose({ input })
</script>

<template>
  <InputNumber v-if="show" ref="input" v-model:value="value" :max="3" allow-clear>
    <template v-if="unit" #suffix>
      <i>{{ unit }}</i>
    </template>
    <template #clearIcon>
      <b>{{ value }}</b>
    </template>
    <template #upHandler>
      <u>+{{ value }}</u>
    </template>
  </InputNumber>
</template>
