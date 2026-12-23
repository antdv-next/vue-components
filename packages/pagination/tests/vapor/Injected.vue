<script setup lang="ts">
import { inject } from 'vue'

const text = inject('text', 'nothing')
</script>

<template>
  <b>{{ text }}</b>
</template>
