<script setup lang="ts">
import Segmented from '@v-c/segmented'

defineProps<{ rows: boolean[] }>()

const options = ['a', 'b', 'c']
</script>

<template>
  <Segmented v-for="(on, i) in rows" :key="i" :options="options" :value="on ? 'a' : 'b'" />
</template>
