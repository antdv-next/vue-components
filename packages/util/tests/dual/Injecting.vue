<script setup lang="ts">
import { inject } from 'vue'

defineProps<{ label: string }>()
const theme = inject('theme', 'none')
defineExpose({ hello: 'injecting' })
</script>

<template>
  <em>{{ label }}-{{ theme }}</em>
</template>
