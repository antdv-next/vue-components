<script setup lang="ts">
defineProps<{ color: string, label: any, closable: boolean }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <span
    :style="{
      backgroundColor: color,
      color: '#fff',
      padding: '2px 8px',
      borderRadius: '4px',
      marginRight: '4px',
      display: 'inline-flex',
      alignItems: 'center',
    }"
  >
    {{ label }}
    <span
      v-if="closable"
      :style="{ marginLeft: '4px', cursor: 'pointer' }"
      @click.stop="$emit('close')"
    >
      ×
    </span>
  </span>
</template>
