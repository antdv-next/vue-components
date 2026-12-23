<script setup lang="ts">
import InputNumber from '../src'
import './assets/index.less'

const onClear = () => console.log('clear')
</script>

<template>
  <div style="display: flex; gap: 12px; margin: 10px">
    <InputNumber allow-clear :default-value="100" @clear="onClear" />
    <InputNumber :allow-clear="{ clearIcon: '⌫', label: 'Clear amount' }" :default-value="0" />
    <InputNumber :allow-clear="{ disabled: true }" :default-value="100" />
    <InputNumber suffix="RMB" allow-clear :default-value="100" />
  </div>
</template>
