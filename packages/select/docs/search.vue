<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'

const options = Array.from({ length: 1000 }, (_, index) => ({ value: index, label: `Label ${index}`, disabled: index % 10 === 7 }))
const search = ref('')
</script>

<template>
  <Select
    :options="options"
    :show-search="{ optionFilterProp: 'label' }"
    placeholder="Search 1000 options"
    :style="{ width: '240px' }"
    @search="search = $event"
  />
  <p>search: {{ search }}</p>
</template>
