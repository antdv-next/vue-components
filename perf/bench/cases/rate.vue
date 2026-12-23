<script setup lang="ts">
import Rate from '@v-c/rate'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Rate v-for="(on, i) in rows" :key="i" :value="on ? 3 : 2" />
</template>
