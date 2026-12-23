<script setup lang="ts">
defineProps<{ text: string | number }>()
</script>

<template>
  <div>
    <div style="background: orange">
      {{ text }}
    </div>
  </div>
</template>
