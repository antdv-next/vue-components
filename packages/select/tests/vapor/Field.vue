<script setup lang="ts">
import { useTemplateRef } from 'vue'

/** An input component, which gets everything as attributes */
defineOptions({ inheritAttrs: false })

const input = useTemplateRef<HTMLInputElement>('input')
defineExpose({
  focus: () => input.value?.focus(),
  blur: () => input.value?.blur(),
  input,
})
</script>

<template>
  <label class="field"><input ref="input" v-bind="$attrs"></label>
</template>
