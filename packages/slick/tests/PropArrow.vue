<script setup lang="ts">
/** An arrow that needs what the slider gives it from the start. */
const props = defineProps<{ currentSlide: number, slideCount: number, onSetup: (...args: number[]) => void }>()

props.onSetup(props.currentSlide, props.slideCount)
</script>

<template>
  <button>{{ currentSlide.toFixed(0) }}/{{ slideCount }}</button>
</template>
