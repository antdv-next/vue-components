<script setup lang="ts">
defineProps<{ paths: string[], reverse: boolean, type: string }>()
</script>

<template>
  <i :class="`custom-icon-${type}`" style="font-size: 16px">
    <svg
      viewBox="0 0 1024 1024"
      width="1em"
      height="1em"
      fill="currentColor"
      :style="{ verticalAlign: '-.125em', transform: `rotate(${(reverse && 180) || 0}deg)` }"
    >
      <path v-for="(path, i) in paths" :key="i" :d="path" />
    </svg>
  </i>
</template>
