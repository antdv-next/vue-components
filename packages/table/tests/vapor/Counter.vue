<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ label?: any, onGone?: () => void }>()
const count = ref(0)

onBeforeUnmount(() => props.onGone?.())
</script>

<template>
  <b class="counter" @click="count += 1">{{ label }}{{ count }}</b>
</template>
