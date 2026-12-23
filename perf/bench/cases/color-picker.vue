<script setup lang="ts">
import ColorPicker from '@v-c/color-picker'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <ColorPicker v-for="(on, i) in rows" :key="i" :value="on ? '#1677ff' : '#f5222d'" />
</template>
