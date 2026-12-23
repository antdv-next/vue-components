<script setup lang="ts">
defineProps<{ left: number }>()
</script>

<template>
  <div class="drag-box" :style="{ left: `${left}px` }">
    <slot />
  </div>
</template>
