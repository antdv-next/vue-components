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

function onSelect(option: any, prefix: string) {
  console.log('Select:', prefix, '-', option.value)
}

function onFocus() {
  console.log('onFocus')
}

function onBlur() {
  console.log('onBlur')
}
</script>

<template>
  <Mentions
    auto-focus
    :rows="3"
    default-value="Hello World"
    :options="options"
    @select="onSelect"
    @focus="onFocus"
    @blur="onBlur"
  />
</template>
