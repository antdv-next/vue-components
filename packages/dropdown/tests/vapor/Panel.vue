<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'

const props = defineProps<{ label?: string, onFocused?: (options?: FocusOptions) => void, onGone?: () => void }>()

const count = ref(0)
const item = ref<HTMLElement>()
defineExpose({
  focus: (options?: FocusOptions) => {
    props.onFocused?.(options)
    item.value!.focus(options)
  },
})
onBeforeUnmount(() => props.onGone?.())
</script>

<template>
  <ul role="menu" tabindex="0">
    <li ref="item" role="menuitem" tabindex="-1" @mouseenter="count++">
      {{ label }}{{ count }}
    </li>
  </ul>
</template>
