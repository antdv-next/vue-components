<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'

const input = ref()
const element = ref('')
const wrapped = ref(false)
</script>

<template>
  <button type="button" @click="input.focus({ cursor: 'start' })">
    focus start
  </button>
  <button type="button" @click="input.focus({ cursor: 'end' })">
    focus end
  </button>
  <button type="button" @click="input.focus({ cursor: 'all' })">
    focus all
  </button>
  <button type="button" @click="input.focus(); input.setSelectionRange(1, 3)">
    select 1 to 3
  </button>
  <button type="button" @click="wrapped = !wrapped">
    wrapper: {{ wrapped }}
  </button>
  <button type="button" @click="element = input.nativeElement.className">
    nativeElement: {{ element }}
  </button>
  <p><Input ref="input" default-value="methods" :suffix="wrapped ? 'suffix' : undefined" /></p>
</template>
