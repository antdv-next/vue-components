<script setup lang="ts">
import { Circle } from '@v-c/progress'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Circle v-for="(on, i) in rows" :key="i" :percent="on ? 80 : 20" />
</template>
