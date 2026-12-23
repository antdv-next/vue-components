<script setup lang="ts">
import type { ListRef } from '../../src'
import { ref } from 'vue'
import VirtualList from '../../src'

defineOptions({ inheritAttrs: false })

defineProps<{ label?: string, tall?: boolean, gone?: boolean, onRow?: (id: number) => void }>()

const list = ref<ListRef>()

defineExpose({ getList: () => list.value })
</script>

<template>
  <VirtualList v-if="!gone" ref="list" item-key="id" :height="100" :item-height="20" v-bind="$attrs">
    <template #default="{ item, index, offsetX, style }">
      <b v-if="tall && item.id === 0" class="row tall">{{ item.id }}</b>
      <p v-else class="row" :style="style" :title="`${index}-${offsetX}`" @click="onRow?.(item.id)">
        {{ label }}{{ item.text ?? item.id }}
      </p>
    </template>
  </VirtualList>
</template>
