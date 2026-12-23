<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ label: string }>()

const count = ref(0)
</script>

<template>
  <button type="button" @click.stop="count += 1">
    {{ label }}: {{ count }}
  </button>
</template>
