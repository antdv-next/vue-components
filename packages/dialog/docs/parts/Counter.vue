<script setup lang="ts">
import { ref } from 'vue'

const count = ref(0)
</script>

<template>
  <button type="button" class="counter" @click="count++">
    clicked {{ count }} times
  </button>
</template>
