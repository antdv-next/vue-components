<script setup lang="ts">
import { shallowRef } from 'vue'

defineProps<{ name: string }>()

const hovered = shallowRef(0)
</script>

<template>
  <span @mouseenter="hovered++">{{ name }} ({{ hovered }})</span>
</template>
