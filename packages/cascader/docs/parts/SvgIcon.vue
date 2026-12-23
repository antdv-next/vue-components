<script setup lang="ts">
defineProps<{ path: string }>()
</script>

<template>
  <i>
    <svg
      viewBox="0 0 1024 1024"
      width="1em"
      height="1em"
      fill="currentColor"
      :style="{
        verticalAlign: '-.125em',
        margin: 'auto',
      }"
    >
      <path :d="path" />
    </svg>
  </i>
</template>
