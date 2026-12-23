<script setup lang="ts">
defineProps<{ selected?: boolean }>()
</script>

<template>
  <span class="customize-icon" :class="{ 'selected-icon': selected }" />
</template>
