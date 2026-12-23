<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ label: string }>()

// Stays while other options are opened and checked
const stars = ref(0)
</script>

<template>
  <span>{{ label }} <a @click.stop="stars++">★{{ stars }}</a></span>
</template>
