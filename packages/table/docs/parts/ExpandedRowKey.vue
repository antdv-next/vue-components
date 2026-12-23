<script setup lang="ts">
defineProps<{ record: Record<string, any> }>()
</script>

<template>
  <p :style="{ margin: 0 }">
    expandedRowRender:{{ record.key }}
  </p>
</template>
