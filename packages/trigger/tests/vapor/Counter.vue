<script setup lang="ts">
import { onUnmounted, ref } from 'vue'

const props = defineProps<{ label?: string, onGone?: () => void }>()

const count = ref(0)
onUnmounted(() => props.onGone?.())
</script>

<template>
  <b class="counter" @click="count++">{{ label }}{{ count }}</b>
</template>
