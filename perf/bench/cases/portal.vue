<script setup lang="ts">
import Portal from '@v-c/portal'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <div v-for="(on, i) in rows" :key="i" :title="String(on)">
    <Portal open>
      <p :title="String(on)" />
    </Portal>
  </div>
</template>
