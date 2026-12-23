<script setup lang="ts">
import MutateObserver from '@v-c/mutate-observer'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <MutateObserver v-for="(on, i) in rows" :key="i">
    <span :title="String(on)">{{ on }}</span>
  </MutateObserver>
</template>
