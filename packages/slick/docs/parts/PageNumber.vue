<script setup lang="ts">
defineProps<{ page: number }>()
</script>

<template>
  <div style="width: 30px; color: blue; border: 1px blue solid">
    {{ page }}
  </div>
</template>
