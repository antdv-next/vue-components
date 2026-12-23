<script setup lang="ts">
defineProps<{ text: string }>()
</script>

<template>
  <b style="color: red">{{ text }}</b>
</template>
