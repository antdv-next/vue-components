<script setup lang="ts">
defineEmits<{ add: [] }>()
const newItem = defineModel<string>({ required: true })
</script>

<template>
  <div>
    <slot />
    <div :style="{ display: 'flex', padding: '8px', borderTop: '1px solid #e8e8e8' }">
      <input
        v-model="newItem"
        type="text"
        placeholder="Add item"
        :style="{ flex: 1, marginRight: '8px', padding: '4px' }"
      >
      <button type="button" @click="$emit('add')">
        + Add
      </button>
    </div>
  </div>
</template>
