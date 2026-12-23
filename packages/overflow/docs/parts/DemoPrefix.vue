<script setup lang="ts">
defineProps<{ type: 'text' | 'icon' | 'complex' }>()
</script>

<template>
  <div
    v-if="type === 'text'"
    :style="{
      padding: '6px 12px',
      background: '#e6f7ff',
      border: '1px solid #91d5ff',
      borderRadius: '4px',
      color: '#1890ff',
      fontWeight: 'bold',
    }"
  >
    标签:
  </div>
  <div
    v-else-if="type === 'icon'"
    :style="{
      padding: '6px 8px',
      background: '#f6ffed',
      border: '1px solid #b7eb8f',
      borderRadius: '4px',
      color: '#52c41a',
    }"
  >
    🏷️
  </div>
  <div
    v-else
    :style="{
      padding: '4px 8px',
      background: 'linear-gradient(45deg, #f0f0f0, #e6f7ff)',
      border: '1px solid #91d5ff',
      borderRadius: '4px',
      display: 'flex',
      alignItems: 'center',
      gap: '4px',
    }"
  >
    <span style="font-size: 12px">📋</span>
    <span style="font-size: 12px; color: #1890ff">分类:</span>
  </div>
</template>
