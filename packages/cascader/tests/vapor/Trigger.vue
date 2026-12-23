<script setup lang="ts">
import { shallowRef } from 'vue'

defineProps<{ text: string }>()

const button = shallowRef<HTMLButtonElement>()
defineExpose({ focus: () => button.value?.focus() })
</script>

<template>
  <div class="raw component">
    <button ref="button" type="button">
      {{ text }}
    </button>
  </div>
</template>
