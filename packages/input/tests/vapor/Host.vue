<script setup lang="ts">
import { shallowRef } from 'vue'
import Input from '../../src'

defineProps<{ show: boolean, unit?: string }>()

const value = shallowRef('a')
const input = shallowRef()
defineExpose({ input })

function onChange(e: any) {
  value.value = e.target.value.toUpperCase()
}
</script>

<template>
  <Input v-if="show" ref="input" :value="value" allow-clear @change="onChange">
    <template v-if="unit" #suffix>
      <i>{{ unit }}</i>
    </template>
    <template #clearIcon>
      <b>{{ value.length }}</b>
    </template>
  </Input>
</template>
