<script setup lang="ts">
const props = defineProps<{ data: { index: number }, count: string }>()

function getText() {
  console.log(`rerender ${Date.now()}`)
  return `${props.count} ${props.data.index}`
}
</script>

<template>
  {{ getText() }}
</template>
