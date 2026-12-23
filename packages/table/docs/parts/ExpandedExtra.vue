<script setup lang="ts">
defineProps<{ record: { a: string } }>()
</script>

<template>
  <p>
    extra:{{ record.a }}
  </p>
</template>
