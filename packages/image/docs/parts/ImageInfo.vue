<script setup lang="ts">
import type { ImgInfo } from '../../src'

defineProps<{ image: ImgInfo }>()
</script>

<template>
  <div>{{ JSON.stringify(image) }}</div>
</template>
