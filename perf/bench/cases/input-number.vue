<script setup lang="ts">
import InputNumber from '@v-c/input-number'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <InputNumber v-for="(on, i) in rows" :key="i" :value="on ? 1 : 0" :disabled="on" :max="1" prefix="P" />
</template>
