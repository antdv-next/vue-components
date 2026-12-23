<script setup lang="ts">
import TextArea from '@v-c/textarea'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <TextArea v-for="(on, i) in rows" :key="i" :value="on ? 'on' : 'off'" :disabled="on" allow-clear show-count />
</template>
