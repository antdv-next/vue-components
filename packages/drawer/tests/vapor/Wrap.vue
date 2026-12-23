<script setup lang="ts">
defineProps<{ left: number }>()
</script>

<template>
  <div class="wrap" :style="{ left: `${left}px` }">
    <slot />
  </div>
</template>
