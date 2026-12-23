<script setup lang="ts">
import Upload from '@v-c/upload'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Upload v-for="(on, i) in rows" :key="i" action="/upload" :disabled="on">
    upload
  </Upload>
</template>
