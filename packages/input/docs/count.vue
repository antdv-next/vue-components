<script setup lang="ts">
import { ref } from 'vue'
import Input from '../src'

const max = ref(5)
const cut = (value: string, { max }: { max: number }) => value.slice(0, max)
const words = (value: string) => value.split(/\s+/).filter(Boolean).length
const formatter = ({ value, count, maxLength }: any) => `"${value}" ${count} of ${maxLength}`
</script>

<template>
  <button type="button" @click="max = max === 5 ? 3 : 5">
    max: {{ max }}
  </button>
  <p>Too long is red: <Input show-count default-value="abcdef" :count="{ max }" /></p>
  <p>Cut: <Input default-value="abc" :count="{ show: true, max, exceedFormatter: cut }" /></p>
  <p>Words: <Input default-value="one two" suffix="words" :count="{ show: true, max, strategy: words }" /></p>
  <p>Formatter: <Input default-value="abc" :max-length="8" :show-count="{ formatter }" /></p>
</template>
