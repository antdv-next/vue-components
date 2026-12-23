<script setup lang="ts">
import VirtualList from '@v-c/virtual-list'

defineProps<{ rows: boolean[] }>()

const data = Array.from({ length: 20 }, (_, id) => ({ id }))
</script>

<template>
  <VirtualList
    v-for="(on, i) in rows"
    :key="i"
    :data="data"
    :height="60"
    :item-height="20"
    item-key="id"
    :direction="on ? 'rtl' : 'ltr'"
  >
    <template #default="{ item }">
      <p :title="String(on)">
        {{ item.id }}
      </p>
    </template>
  </VirtualList>
</template>
