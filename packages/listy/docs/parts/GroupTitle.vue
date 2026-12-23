<script setup lang="ts">
/** The header of a group with a title, a description and the number of its items. */
defineProps<{ title: string, description: string, accent: string, count: number }>()
</script>

<template>
  <div
    :style="{
      padding: '12px 16px',
      background: accent,
      borderBottom: '1px solid #eaeaea',
      boxShadow: 'inset 0 -1px 0 rgba(0,0,0,0.04)',
    }"
  >
    <div :style="{ fontSize: '16px', fontWeight: '600px' }">
      {{ title }}
    </div>
    <div :style="{ fontSize: '12px', color: '#555' }">
      {{ description }}
    </div>
    <div :style="{ marginTop: '4px', fontSize: '12px', color: '#888' }">
      {{ count }} items
    </div>
  </div>
</template>
