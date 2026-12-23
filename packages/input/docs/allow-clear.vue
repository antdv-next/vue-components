<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'
import './assets/index.less'

const value = ref('')

function handleChange(e: any) {
  value.value = (e.target as HTMLInputElement).value
}
</script>

<template>
  <div style="height: 100vh">
    <Input prefix-cls="vc-input" allow-clear placeholder="uncontrolled" />
    <br>
    <br>
    <Input
      prefix-cls="vc-input"
      :allow-clear="{ clearIcon: '✖' }"
      :value="value"
      placeholder="controlled"
      @change="handleChange"
    />
    <br>
    <br>
    <Input
      prefix-cls="vc-input"
      :allow-clear="{ tabIndex: -1 }"
      placeholder="clear button skipped by Tab navigation"
    />
  </div>
</template>
