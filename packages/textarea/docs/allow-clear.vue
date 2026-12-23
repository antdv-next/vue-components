<script setup lang="ts">
import { ref } from 'vue'
import Textarea from '../src'
import './assets/index.less'

const value = ref('')

function onChange(e: any) {
  value.value = (e.target as HTMLTextAreaElement).value
}
</script>

<template>
  <div>
    <Textarea prefix-cls="vc-textarea" allow-clear placeholder="uncontrolled" />
    <br>
    <br>
    <Textarea
      prefix-cls="vc-textarea"
      :allow-clear="{ clearIcon: '✖' }"
      :value="value"
      placeholder="controlled"
      @change="onChange"
    />
  </div>
</template>
