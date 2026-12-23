<script setup lang="ts">
import Select from '@v-c/select'

defineProps<{ rows: boolean[] }>()

const options = [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]
</script>

<template>
  <Select v-for="(on, i) in rows" :key="i" :value="on ? 'on' : 'off'" :options="options" allow-clear />
</template>
