<script setup lang="ts">
import Dialog from '@v-c/dialog'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Dialog
    v-for="(on, i) in rows"
    :key="i"
    :get-container="false"
    :focus-trap="false"
    visible
    :title="on ? 'on' : 'off'"
    footer="Footer"
  >
    content
  </Dialog>
</template>
