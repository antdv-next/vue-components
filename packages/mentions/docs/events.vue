<script setup lang="ts">
import Mentions from '@v-c/mentions'
import { shallowRef } from 'vue'

const options = [
  { value: 'light', label: 'Light' },
  { value: 'bamboo', label: 'Bamboo' },
  { value: 'cat', label: 'Cat', disabled: true },
  { value: 'dog', label: 'Dog' },
]

const log = shallowRef<string[]>([])
function add(text: string) {
  log.value = [...log.value.slice(-9), text]
}
</script>

<template>
  <div>
    <Mentions
      :rows="3"
      placeholder="type @"
      default-value="Hello World"
      :options="options"
      style="width: 300px"
      @focus="add('focus')"
      @blur="add('blur')"
      @search="(text, prefix) => add(`search ${prefix}${text}`)"
      @select="(option, prefix) => add(`select ${prefix}${option.value}`)"
      @press-enter="add('enter')"
    />
    <pre class="log">{{ log.join('\n') }}</pre>
  </div>
</template>
