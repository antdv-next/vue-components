<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

const props = defineProps<{ text: any, onMount?: () => void, onUnmount?: () => void, onPick?: () => void }>()

onMounted(() => props.onMount?.())
onUnmounted(() => props.onUnmount?.())
</script>

<template>
  <button @click="onPick?.()">
    {{ text }}
  </button>
</template>
