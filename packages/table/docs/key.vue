<script setup lang="ts">
import KeyDemo from './parts/KeyDemo.vue'

const data = [
  { a: '123' },
  { a: 'cdd', b: 'edd' },
  { a: '1333', c: 'eee', d: 2 },
]
</script>

<template>
  <div>
    <h2>specify key</h2>
    <KeyDemo :data="data" />
  </div>
</template>
