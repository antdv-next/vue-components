<script setup lang="ts">
import { ref } from 'vue'

defineOptions({ inheritAttrs: false })
defineProps<{ label?: string }>()

const input = ref<HTMLInputElement>()
defineExpose({ focus: () => input.value!.focus() })
</script>

<template>
  <label v-bind="$attrs"><input ref="input">{{ label }}</label>
</template>
