<script setup lang="ts">
/** Sets attributes on its root that may also come from the outside. */
defineProps<{ locked?: boolean, text?: string }>()
</script>

<template>
  <input :disabled="locked" :title="text" class="own">
</template>
