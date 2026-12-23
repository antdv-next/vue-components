<script setup lang="ts">
/** The content of a row or a header, for a render function. Pass its look as `style`. */
defineProps<{ text: string | number }>()
</script>

<template>
  <div>{{ text }}</div>
</template>
