<script setup lang="ts">
defineProps<{ checked: boolean }>()
</script>

<template>
  <span class="vc-checkbox" :class="{ 'vc-checkbox-checked': checked }">
    <input type="checkbox" class="vc-checkbox-input" :checked="checked">
  </span>
</template>
