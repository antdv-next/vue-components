<script setup lang="ts">
import Mentions from '../src'

const options = [
  {
    value: 'light',
    key: '1128',
    label: 'Light (ID: 1128)',
  },
  {
    value: 'bamboo',
    key: '903',
    label: 'Bamboo (ID: 903)',
  },
  {
    value: 'light',
    key: '1706',
    label: 'Cat (ID: 1706)',
  },
]

function filterOption(input: string, { key }: { key?: string }) {
  return (key || '').includes(input)
}
</script>

<template>
  <Mentions
    :style="{ width: '100%', fontSize: '30px' }"
    :filter-option="filterOption"
    auto-focus
    :options="options"
  />
</template>
