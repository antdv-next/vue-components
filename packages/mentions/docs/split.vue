<script setup lang="ts">
import Mentions from '../src'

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

function validateSearch(text: string) {
  console.log('~~>', text)
  return text.length <= 3
}
</script>

<template>
  <div>
    <h1>Customize Split Logic</h1>
    <p>Only validate string length less than 3</p>
    <Mentions
      :style="{ width: '100%', fontSize: '50px' }"
      split=""
      :validate-search="validateSearch"
      auto-focus
      :options="options"
    />
  </div>
</template>
