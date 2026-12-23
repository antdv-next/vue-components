<script setup lang="ts">
import Tooltip from '@v-c/tooltip'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Tooltip v-for="(on, i) in rows" :key="i" overlay="tooltip" :placement="on ? 'top' : 'bottom'">
    <button type="button" :title="String(on)">
      target
    </button>
  </Tooltip>
</template>
