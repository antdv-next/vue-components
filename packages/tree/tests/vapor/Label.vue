<script setup lang="ts">
import { onBeforeUnmount } from 'vue'

const props = defineProps<{ text: string, onGone?: () => void }>()

onBeforeUnmount(() => props.onGone?.())
</script>

<template>
  <em class="label">{{ text }}</em>
</template>
