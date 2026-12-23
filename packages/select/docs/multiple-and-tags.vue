<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'

const options = Array.from({ length: 30 }, (_, index) => ({ value: `v${index}`, label: `Label ${index}` }))
const value = ref<string[]>(['v1', 'v2', 'v3', 'v4'])
const tags = ref<string[]>([])
</script>

<template>
  <p>
    <Select
      mode="multiple"
      :value="value"
      :options="options"
      max-tag-count="responsive"
      :max-tag-placeholder="(omitted: any[]) => `+${omitted.length}`"
      allow-clear
      :style="{ width: '320px' }"
      @change="value = $event"
    />
  </p>
  <p>At most 3</p>
  <Select mode="multiple" :max-count="3" :options="options" :style="{ width: '320px' }" />
  <p>Tags, split by a comma: {{ tags }}</p>
  <Select mode="tags" :value="tags" :token-separators="[',']" :options="options" :style="{ width: '320px' }" @change="tags = $event" />
</template>
