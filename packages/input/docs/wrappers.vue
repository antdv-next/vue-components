<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'

const prefix = ref<string>()
const addon = ref<string>()
const unit = ref('kg')
</script>

<template>
  <button type="button" @click="prefix = prefix ? undefined : '$'">
    prefix
  </button>
  <button type="button" @click="addon = addon ? undefined : 'https://'">
    addon
  </button>
  <button type="button" @click="unit = unit === 'kg' ? 'lb' : 'kg'">
    unit
  </button>
  <p>
    <Input class="custom" style="outline: 1px dashed orange" default-value="style stays on the root" :prefix="prefix" :addon-before="addon" />
  </p>
  <p>
    <Input default-value="1">
      <template #suffix>
        <i>{{ unit }}</i>
      </template>
      <template #addonAfter>
        <b>{{ unit }}</b>
      </template>
    </Input>
  </p>
</template>
