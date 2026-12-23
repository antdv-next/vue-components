<script setup lang="ts">
import Tooltip from '@v-c/tooltip'

defineProps<{ description: string }>()
</script>

<template>
  <Tooltip placement="topLeft" :overlay="description">
    <span :title="description">{{ description }}</span>
  </Tooltip>
</template>
