<script setup lang="ts">
defineProps<{ value: string }>()

const emit = defineEmits<{ input: [value: string] }>()
</script>

<template>
  <div class="custom-panel">
    <slot />
    <input :value="value" @input="emit('input', ($event.target as HTMLInputElement).value)">
  </div>
</template>
