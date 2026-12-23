<script setup lang="ts">
import type { BaseSliderProps } from '../../src'

defineProps<Pick<BaseSliderProps, 'type' | 'max' | 'value' | 'disabled' | 'onChange' | 'onChangeComplete'>>()
</script>

<template>
  <label style="display: flex; gap: 8px;">
    <span style="width: 40px;">{{ type }}</span>
    <input
      type="range"
      :max="max ?? 100"
      :value="value"
      :disabled="disabled"
      @input="onChange(Number(($event.target as HTMLInputElement).value))"
      @change="onChangeComplete(Number(($event.target as HTMLInputElement).value))"
    >
  </label>
</template>
