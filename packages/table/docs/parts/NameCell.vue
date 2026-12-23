<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ record: any }>()

const count = ref(0)
</script>

<template>
  <button type="button" @click.stop="count += 1">
    {{ record.name }} ({{ count }})
  </button>
</template>
