<script setup lang="ts">
defineProps<{ path: string, align?: boolean }>()
</script>

<template>
  <i>
    <svg
      viewBox="0 0 1024 1024"
      width="1em"
      height="1em"
      fill="currentColor"
      :style="align ? { verticalAlign: '-0.125em' } : {}"
    >
      <path :d="path" />
    </svg>
  </i>
</template>
