<script setup lang="ts">
defineEmits<{ edit: [e: MouseEvent], delete: [e: MouseEvent] }>()
</script>

<template>
  <span class="cus-label">
    <span>operations:</span>
    <span :style="{ color: 'blue' }" @click="$emit('edit', $event)">Edit</span>
    <label @click.stop><input type="checkbox"> checked</label>
    <span :style="{ color: '#EB0000' }" @click="$emit('delete', $event)">Delete</span>
  </span>
</template>
