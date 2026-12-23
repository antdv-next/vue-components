<script setup lang="ts">
import type { InputNumberRef } from '../src'
import { ref } from 'vue'
import InputNumber from '../src'
import './assets/index.less'

const inputRef = ref<InputNumberRef | null>(null)
</script>

<template>
  <div style="margin: 10px">
    <InputNumber ref="inputRef" aria-label="focus example" :value="10" style="width: 100px" />
    <div style="margin-top: 10px">
      <button type="button" @click="inputRef?.focus({ cursor: 'start' })">
        focus at start
      </button>
      <button type="button" @click="inputRef?.focus({ cursor: 'end' })">
        focus at end
      </button>
      <button type="button" @click="inputRef?.focus({ cursor: 'all' })">
        focus to select all
      </button>
      <button type="button" @click="inputRef?.focus({ preventScroll: true })">
        focus prevent scroll
      </button>
    </div>
  </div>
</template>
