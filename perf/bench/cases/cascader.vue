<script setup lang="ts">
import Cascader from '@v-c/cascader'

defineProps<{ rows: boolean[] }>()

const options = [
  { value: 'on', label: 'On', children: [{ value: 'high', label: 'High' }, { value: 'low', label: 'Low' }] },
  { value: 'off', label: 'Off' },
]
const HIGH = ['on', 'high']
const OFF = ['off']
</script>

<template>
  <Cascader v-for="(on, i) in rows" :key="i" :value="on ? HIGH : OFF" :options="options" allow-clear />
</template>
