<script setup lang="ts">
import { onUnmounted, ref } from 'vue'

const props = defineProps<{ text?: string, onGone?: () => void }>()

const count = ref(0)
onUnmounted(() => props.onGone?.())
</script>

<template>
  <button class="counter" type="button" @click="count++">
    {{ text }}{{ count }}
  </button>
</template>
