<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ label?: string, onGone?: () => void }>()

const count = ref(0)
onBeforeUnmount(() => props.onGone?.())
</script>

<template>
  <button class="counter" @click="count++">
    {{ label }}{{ count }}
  </button>
</template>
