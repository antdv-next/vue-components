<script setup lang="ts">
defineProps<{ label: string, age: number, email: string }>()
</script>

<template>
  <div :style="{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }">
    <span>
      <strong>{{ label }}</strong>
      <span :style="{ marginLeft: '8px', color: '#999' }">Age:{{ age }}</span>
    </span>
    <span :style="{ color: '#666', fontSize: '12px' }">{{ email }}</span>
  </div>
</template>
