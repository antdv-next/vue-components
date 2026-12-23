<script setup lang="ts">
import { computed, ref } from 'vue'
import Mentions from '../src'

const OPTIONS: Record<string, string[]> = {
  '@': ['light', 'bamboo', 'cat'],
  '#': ['123', '456', '7890'],
}

const prefix = ref('@')

function onSearch(_text: string, nextPrefix: string) {
  prefix.value = nextPrefix
}

const options = computed(() => {
  return (OPTIONS[prefix.value] || []).map(value => ({
    value,
    key: value,
    label: value,
  }))
})
</script>

<template>
  <div>
    @ for string, # for number
    <Mentions
      :prefix="['@', '#']"
      :style="{ width: '100%', fontSize: '50px' }"
      auto-focus
      :options="options"
      @search="onSearch"
    />
  </div>
</template>
