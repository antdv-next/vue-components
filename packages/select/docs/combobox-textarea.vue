<script setup lang="ts">
import { computed, ref } from 'vue'
import Select from '../src'

const value = ref('')
const options = computed(() => !value.value || value.value.includes('@')
  ? []
  : ['gmail.com', 'outlook.com', 'example.com'].map(domain => ({ value: `${value.value}@${domain}` })))
</script>

<template>
  <p>
    <Select
      mode="combobox"
      :value="value"
      :options="options"
      :not-found-content="null"
      placeholder="email"
      :style="{ width: '240px' }"
      @change="value = $event"
    />
  </p>
  <p>With a textarea</p>
  <Select
    mode="combobox"
    :value="value"
    :options="options"
    :not-found-content="null"
    :components="{ input: 'textarea' }"
    :style="{ width: '240px' }"
    @change="value = $event"
  />
</template>
