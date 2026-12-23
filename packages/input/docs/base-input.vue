<script setup lang="ts">
import { ref } from 'vue'
import { BaseInput } from '../src'

const value = ref('field')
const suffix = ref<string | undefined>('suffix')
const area = ref<HTMLTextAreaElement>()
</script>

<template>
  <button type="button" @click="suffix = suffix ? undefined : 'suffix'">
    suffix
  </button>
  <p>The field binds what it gets</p>
  <BaseInput
    prefix-cls="vc-input"
    :value="value"
    :suffix="suffix"
    allow-clear
    style="color: green"
    :handle-reset="() => { value = '' }"
    :trigger-focus="() => area?.focus()"
  >
    <template #input="{ inputProps }">
      <textarea ref="area" v-bind="inputProps" v-model="value" />
    </template>
  </BaseInput>
  <p>Added to whatever is in the default slot</p>
  <BaseInput prefix-cls="vc-input" :value="value" :suffix="suffix" style="color: green">
    <input readonly>
  </BaseInput>
</template>
