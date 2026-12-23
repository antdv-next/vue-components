<script setup lang="ts">
import { ref } from 'vue'
import Mentions, { useUnstableContextProvider } from '../src'

const options = [
  {
    value: 'light',
    label: 'Light',
  },
  {
    value: 'bamboo',
    label: 'Bamboo',
  },
  {
    value: 'cat',
    label: 'Cat',
  },
]

const open = ref(true)
useUnstableContextProvider({ open })

function onScroll(event: Event) {
  console.log(event)
}
</script>

<template>
  <Mentions
    :rows="3"
    default-value="Hello @ World @"
    :options="options"
    @scroll="onScroll"
  />
</template>
