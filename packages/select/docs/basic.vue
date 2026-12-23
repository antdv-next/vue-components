<script setup lang="ts">
import { reactive, ref, useTemplateRef } from 'vue'
import Select from '../src'

const value = ref<string>()
const disabled = ref(false)
const loading = ref(false)
const cleared = ref(0)
const options = reactive([
  { value: 'jack', label: 'Jack' },
  { value: 'lucy', label: 'Lucy' },
  { value: 'disabled', label: 'Disabled', disabled: true },
])
const select = useTemplateRef<any>('select')
</script>

<template>
  <button type="button" @click="disabled = !disabled">
    disabled: {{ disabled }}
  </button>
  <button type="button" @click="loading = !loading">
    loading: {{ loading }}
  </button>
  <button type="button" @click="options.push({ value: `new${options.length}`, label: `New ${options.length}` })">
    add an option
  </button>
  <button type="button" @click="select.focus()">
    focus
  </button>
  <p>
    <Select
      ref="select"
      :value="value"
      :options="options"
      :disabled="disabled"
      :loading="loading"
      placeholder="Pick one"
      allow-clear
      suffix-icon="▾"
      :style="{ width: '240px' }"
      @change="value = $event"
      @clear="cleared++"
    />
  </p>
  <p>value: {{ value }}, cleared: {{ cleared }}</p>
</template>
