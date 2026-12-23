<script setup lang="ts">
defineProps<{ title: string }>()
</script>

<template>
  <span class="titled" :title="title" style="display: inline-block; border-bottom: 1px dotted">
    <slot />
  </span>
</template>
