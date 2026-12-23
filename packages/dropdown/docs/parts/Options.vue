<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ items: string[], selected?: string[] }>()
const emit = defineEmits<{ select: [item: string] }>()

const list = ref<HTMLElement>()
defineExpose({ focus: (options?: FocusOptions) => list.value!.querySelector<HTMLElement>('[role=menuitem]')?.focus(options) })
</script>

<template>
  <ul ref="list" role="menu" style="margin: 0; padding: 4px; background: white; border: 1px solid #ccc; list-style: none">
    <li
      v-for="item in items"
      :key="item"
      role="menuitem"
      tabindex="-1"
      style="padding: 4px 12px; cursor: pointer"
      :style="{ fontWeight: selected?.includes(item) ? 'bold' : 'normal' }"
      @click="emit('select', item)"
      @keydown.enter="emit('select', item)"
    >
      {{ item }}
    </li>
  </ul>
</template>
