<script setup lang="ts">
import { onMounted, onUnmounted, shallowRef } from 'vue'

const props = defineProps<{ text: string, onLog?: (entry: string) => void }>()

const count = shallowRef(0)

onMounted(() => props.onLog?.(`+${props.text}`))
onUnmounted(() => props.onLog?.(`-${props.text}`))
</script>

<template>
  <button class="counter" @click="count++">
    {{ text }} {{ count }}
  </button>
</template>
