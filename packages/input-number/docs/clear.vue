<script setup lang="ts">
import { ref } from 'vue'
import InputNumber from '../src'

const value = ref<any>(1)
const cleared = ref(0)
</script>

<template>
  <p><InputNumber :default-value="1" allow-clear @clear="cleared++" /> cleared: {{ cleared }}</p>
  <p><InputNumber v-model:value="value" :allow-clear="{ clearIcon: 'x', label: 'Erase' }" suffix="kg" /> {{ value }}</p>
  <p>
    <InputNumber :default-value="1" allow-clear>
      <template #clearIcon>
        <b>clear</b>
      </template>
    </InputNumber>
  </p>
</template>
