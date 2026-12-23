<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ text: string }>()

const count = ref(0)
</script>

<template>
  <span @click="count += 1">{{ text }} <small v-if="count">({{ count }})</small></span>
</template>
