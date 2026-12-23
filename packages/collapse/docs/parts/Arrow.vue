<script setup lang="ts">
defineProps<{ open: boolean }>()
</script>

<template>
  <span class="demo-arrow" :style="{ transform: `rotate(${open ? 90 : 0}deg)` }">&gt;</span>
</template>

<style>
.demo-arrow {
  display: inline-block;
  margin-right: 8px;
  transition: transform 0.3s;
}
</style>
