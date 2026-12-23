<script setup lang="ts">
import Tabs from '@v-c/tabs'

defineProps<{ rows: boolean[] }>()

const items = [
  { key: '1', label: 'One', children: 'First' },
  { key: '2', label: 'Two', children: 'Second' },
  { key: '3', label: 'Three', children: 'Third', disabled: true },
]
</script>

<template>
  <Tabs v-for="(on, i) in rows" :key="i" :items="items" :active-key="on ? '1' : '2'" />
</template>
