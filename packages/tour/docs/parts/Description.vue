<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <div>
    <span>{{ text }}</span>
    <button>帮助文档</button>
  </div>
</template>
