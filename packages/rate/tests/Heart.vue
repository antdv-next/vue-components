<script setup lang="ts">
import { onUnmounted } from 'vue'

const props = defineProps<{ onUnmount?: () => void }>()
onUnmounted(() => props.onUnmount?.())
</script>

<template>
  <b class="heart">♥</b>
</template>
