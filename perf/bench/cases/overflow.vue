<script setup lang="ts">
import Overflow from '@v-c/overflow'

defineProps<{ rows: boolean[] }>()

// Three of four items, like the tags of a Select
const data = ['a', 'b', 'c', 'd']
</script>

<template>
  <Overflow v-for="(on, i) in rows" :key="i" :data="data" :max-count="on ? 3 : 2" :title="String(on)" suffix="end">
    <template #renderItem="item">
      <span :title="String(on)">{{ item }}</span>
    </template>
  </Overflow>
</template>
