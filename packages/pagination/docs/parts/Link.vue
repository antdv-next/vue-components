<script setup lang="ts">
defineOptions({ name: 'PaginationLink' })
defineProps<{ href?: string, text: string }>()
</script>

<template>
  <a :href="href">{{ text }}</a>
</template>
