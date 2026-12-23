<script setup lang="ts">
import Mentions from '@v-c/mentions'
import { computed, shallowRef } from 'vue'

const OPTIONS: Record<string, string[]> = {
  '@': ['light', 'bamboo', 'cat'],
  '#': ['123', '456', '7890'],
}

const prefix = shallowRef('@')
const options = computed(() => OPTIONS[prefix.value]!.map(value => ({ value, label: value })))

function validateSearch(text: string) {
  return text.length <= 3
}
</script>

<template>
  <div>
    <p>@ for names, # for numbers, in a larger font</p>
    <Mentions
      :prefix="['@', '#']"
      :options="options"
      style="width: 400px; font-size: 40px"
      @search="(_, next) => prefix = next"
    />
    <p>No split, at most 3 letters</p>
    <Mentions split="" :validate-search="validateSearch" :options="options" :filter-option="false" />
  </div>
</template>
