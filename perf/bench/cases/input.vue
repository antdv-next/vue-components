<script setup lang="ts">
import Input from '@v-c/input'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Input v-for="(on, i) in rows" :key="i" :value="on ? 'on' : 'off'" :disabled="on" allow-clear prefix="P" />
</template>
