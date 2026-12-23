<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ label: string }>()

const input = ref<HTMLInputElement>()
defineExpose({ nativeElement: input })
</script>

<template>
  <label>{{ label }} <input ref="input"></label>
</template>
