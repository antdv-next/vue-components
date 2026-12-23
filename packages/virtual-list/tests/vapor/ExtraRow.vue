<script setup lang="ts">
import { onUnmounted } from 'vue'

const props = defineProps<{ top: number, onSetup: () => void, onGone: () => void }>()

props.onSetup()
onUnmounted(() => props.onGone())
</script>

<template>
  <em>{{ top }}</em>
</template>
