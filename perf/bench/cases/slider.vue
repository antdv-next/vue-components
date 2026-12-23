<script setup lang="ts">
import Slider from '@v-c/slider'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Slider v-for="(on, i) in rows" :key="i" :value="on ? 80 : 20" />
</template>
