<script setup lang="ts">
import { ref } from 'vue'
import TextArea from '../src'

const field = ref()
const wrapped = ref(false)
const element = ref('')
</script>

<template>
  <button type="button" @click="field.focus()">
    focus
  </button>
  <button type="button" @click="field.resizableTextArea.textArea.select()">
    select
  </button>
  <button type="button" @click="wrapped = !wrapped">
    wrapper: {{ wrapped }}
  </button>
  <button type="button" @click="element = field.nativeElement.tagName">
    nativeElement: {{ element }}
  </button>
  <p><TextArea ref="field" default-value="methods" :show-count="wrapped" /></p>
</template>
