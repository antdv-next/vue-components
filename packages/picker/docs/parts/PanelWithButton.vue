<script setup lang="ts">
const emit = defineEmits<{ change: [] }>()
</script>

<template>
  <div>
    <button type="button" style="display: block" @click="emit('change')">
      Change
    </button>
    <slot>
      <span>My Panel</span>
    </slot>
  </div>
</template>
