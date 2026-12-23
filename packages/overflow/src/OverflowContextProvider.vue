<script setup lang="ts">
import { computed, provide } from 'vue'
import { OverflowContextKey } from './context'

defineOptions({ name: 'OverflowContextProvider', inheritAttrs: false })

const props = defineProps<{ value?: any }>()

provide(
  OverflowContextKey,
  computed(() => props.value!),
)
</script>

<template>
  <slot />
</template>
