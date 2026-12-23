<script setup lang="ts">
import Trigger from '@v-c/trigger'

defineProps<{ rows: boolean[] }>()
</script>

<template>
  <Trigger v-for="(on, i) in rows" :key="i" action="hover" popup="popup" :popup-placement="on ? 'top' : 'bottom'">
    <button type="button" :title="String(on)">
      target
    </button>
  </Trigger>
</template>
