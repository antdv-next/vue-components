<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ day: number }>()

const count = ref(0)
</script>

<template>
  <span class="note" @mouseenter="count += 1">{{ day }}<sup>{{ count }}</sup></span>
</template>
