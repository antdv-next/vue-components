<script setup lang="ts">
defineProps<{ type: 'text' | 'button' }>()

function onMore() {
  // eslint-disable-next-line no-alert
  alert('查看更多')
}
</script>

<template>
  <div
    v-if="type === 'text'"
    :style="{
      padding: '6px 12px',
      background: '#fff1f0',
      border: '1px solid #ffccc7',
      borderRadius: '4px',
      color: '#f5222d',
      fontSize: '12px',
    }"
  >
    (总计)
  </div>
  <button
    v-else
    :style="{
      padding: '4px 8px',
      background: '#f0f0f0',
      border: '1px solid #d9d9d9',
      borderRadius: '4px',
      cursor: 'pointer',
      fontSize: '12px',
    }"
    @click="onMore"
  >
    更多 →
  </button>
</template>
