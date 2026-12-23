<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'

const value = ref('controlled')
const cleared = ref(0)
const disabled = ref(false)
</script>

<template>
  <button type="button" @click="disabled = !disabled">
    disabled: {{ disabled }}
  </button>
  <p><Input allow-clear default-value="uncontrolled" :disabled="disabled" @clear="cleared++" /> cleared: {{ cleared }}</p>
  <p><Input :allow-clear="{ clearIcon: 'x', label: 'Erase' }" :value="value" :disabled="disabled" @change="(e: any) => value = e.target.value" /> {{ value }}</p>
  <p>
    <Input allow-clear default-value="slot" :disabled="disabled">
      <template #clearIcon>
        <b>clear</b>
      </template>
    </Input>
  </p>
  <p><Input :allow-clear="{ tabIndex: -1 }" default-value="skipped by Tab" :disabled="disabled" /></p>
</template>
