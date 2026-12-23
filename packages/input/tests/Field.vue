<script setup lang="ts">
import { shallowRef } from 'vue'

// Declares its value like `ResizableTextArea` does, so it is no attribute
defineProps<{ value?: string }>()
defineEmits<{ input: [e: Event] }>()

const el = shallowRef<HTMLTextAreaElement>()
defineExpose({ el })
</script>

<template>
  <textarea ref="el" :title="value" @input="$emit('input', $event)" />
</template>
