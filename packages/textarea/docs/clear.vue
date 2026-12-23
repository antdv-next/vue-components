<script setup lang="ts">
import { ref } from 'vue'
import TextArea from '../src'

const disabled = ref(false)
const cleared = ref(0)
const suffix = ref('suffix')
</script>

<template>
  <label><input v-model="disabled" type="checkbox"> disabled</label>
  <input v-model="suffix">
  <span> cleared: {{ cleared }}</span>
  <p><TextArea default-value="allow clear" allow-clear :disabled="disabled" :suffix="suffix" @clear="cleared += 1" /></p>
  <p><TextArea default-value="another icon" :allow-clear="{ clearIcon: '×', label: 'Erase' }" /></p>
</template>
