<script setup lang="ts">
import type { SizeChangerOption } from '../size-changer'

defineProps<{
  size?: string | number
  options: SizeChangerOption[]
}>()

const emit = defineEmits<{ select: [value: string, event: Event] }>()

function onChange(event: Event) {
  emit('select', (event.target as HTMLSelectElement).value, event)
}
</script>

<template>
  <select :value="size" @change="onChange">
    <option v-for="option in options" :key="option.value" :value="option.value">
      {{ option.label }}
    </option>
  </select>
</template>
