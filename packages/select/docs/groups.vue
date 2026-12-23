<script setup lang="ts">
import { ref } from 'vue'
import Select from '../src'

const value = ref('lucy')
const groups = [
  { title: 'Manager', people: [{ name: 'Jack', key: 'jack' }, { name: 'Lucy', key: 'lucy' }] },
  { title: 'Engineer', people: [{ name: 'Yimin', key: 'yimin' }, { name: 'Tom', key: 'tom', disabled: true }] },
]
</script>

<template>
  <Select
    v-for="direction in (['ltr', 'rtl'] as const)"
    :key="direction"
    :value="value"
    :options="groups as any"
    :field-names="{ label: 'name', value: 'key', options: 'people', groupLabel: 'title' }"
    :direction="direction"
    :style="{ width: '240px', marginInlineEnd: '16px' }"
    @change="value = $event"
  />
</template>
