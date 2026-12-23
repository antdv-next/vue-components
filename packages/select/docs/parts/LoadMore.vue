<script setup lang="ts">
defineProps<{ loading: boolean, hasMore: boolean }>()
</script>

<template>
  <div>
    <slot />
    <div v-if="loading" :style="{ textAlign: 'center', padding: '8px' }">
      Loading...
    </div>
    <div v-if="!hasMore" :style="{ textAlign: 'center', padding: '8px', color: '#999' }">
      No more data
    </div>
  </div>
</template>
