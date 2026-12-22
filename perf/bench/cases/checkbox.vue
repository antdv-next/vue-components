<script setup lang="ts">
import Checkbox from '@v-c/checkbox'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Checkbox v-for="(on, i) in rows" :key="i" :checked="on" />
</template>
