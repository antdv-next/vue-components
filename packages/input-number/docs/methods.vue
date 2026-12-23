<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const input = ref()
const logs = ref<string[]>([])

function log(...args: any[]) {
  logs.value = [args.map(arg => JSON.stringify(arg)).join(' '), ...logs.value].slice(0, 10)
}
</script>

<template>
  <button type="button" @click="input.focus({ cursor: 'start' })">
    focus start
  </button>
  <button type="button" @click="input.focus({ cursor: 'all' })">
    focus all
  </button>
  <p>
    <InputNumber
      ref="input"
      :default-value="123"
      @change="(value: any) => log('change', value)"
      @step="(value: any, info: any) => log('step', value, info)"
      @press-enter="log('pressEnter')"
      @focus="log('focus')"
      @blur="log('blur')"
    />
  </p>
  <ol>
    <li v-for="(item, i) in logs" :key="i">
      {{ item }}
    </li>
  </ol>
</template>
