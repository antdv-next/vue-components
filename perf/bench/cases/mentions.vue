<script setup lang="ts">
import Mentions from '@v-c/mentions'

defineProps<{ rows: boolean[] }>()

const options = [{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]
</script>

<template>
  <Mentions v-for="(on, i) in rows" :key="i" :value="on ? 'on' : 'off'" :disabled="on" :options="options" />
</template>
