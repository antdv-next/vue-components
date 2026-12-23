<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ label: string, onGone?: () => void }>()

const count = ref(0)
onBeforeUnmount(() => props.onGone?.())
</script>

<template>
  <button type="button" class="counter" @click.stop="count += 1">
    {{ label }}{{ count }}
  </button>
</template>
