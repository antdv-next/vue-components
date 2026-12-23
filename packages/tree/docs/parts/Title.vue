<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ text: string }>()

const count = ref(0)
</script>

<template>
  {{ text }} <button type="button" @click.stop="count += 1">
    {{ count }}
  </button>
</template>
