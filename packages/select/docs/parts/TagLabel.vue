<script setup lang="ts">
defineProps<{ color: string, closable?: boolean }>()
defineEmits<{ close: [event: MouseEvent] }>()
</script>

<template>
  <span :style="{ color, border: '1px solid', padding: '0 4px', marginInlineEnd: '4px' }">
    {{ color }}
    <a v-if="closable" @click="$emit('close', $event)">×</a>
  </span>
</template>
