<script setup lang="ts">
defineProps<{ label: string, closable: boolean }>()
</script>

<template>
  <b class="my-tag">{{ label }}<i v-if="closable"> (click to remove)</i></b>
</template>
