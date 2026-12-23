<script setup lang="ts">
import Dropdown from '@v-c/dropdown'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Dropdown v-for="(on, i) in rows" :key="i" overlay="menu" :placement="on ? 'topLeft' : 'bottomLeft'">
    <button type="button" :title="String(on)">
      target
    </button>
  </Dropdown>
</template>
