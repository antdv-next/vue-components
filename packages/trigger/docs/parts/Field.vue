<script setup lang="ts">
import { ref } from 'vue'

defineProps<{ label: string }>()

const box = ref<HTMLElement>()
defineExpose({ nativeElement: box })
</script>

<template>
  <span>
    {{ label }} <b ref="box" style="padding: 4px 12px; background: #eee">aligned to this</b>
  </span>
</template>
