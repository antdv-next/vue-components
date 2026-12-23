<script setup lang="ts">
defineProps<{ id: number, onRender: (id: number) => void }>()

function count(id: number, onRender: (id: number) => void) {
  onRender(id)
  return id
}
</script>

<template>
  <div class="row">
    {{ count(id, onRender) }}
  </div>
</template>
