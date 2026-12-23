<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const value = ref<number | string>(100)

function onChange(val: any) {
  console.log('onChange:', val, typeof val)
  value.value = val
}
</script>

<template>
  <div style="margin: 10px">
    <InputNumber style="width: 200px" :value="value" prefix="¥" suffix="RMB" @change="onChange" />
  </div>
</template>
